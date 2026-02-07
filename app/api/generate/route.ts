import { buildMasterPrompt } from "@/lib/prompts";
import { createSupabaseAdmin } from "@/lib/supabase";
import { NextResponse } from "next/server";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const { brand, campaign } = await request.json();

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        {
          error:
            "OPENROUTER_API_KEY is not configured. Add it to your .env.local file.",
        },
        { status: 500 }
      );
    }

    if (!brand?.name || !campaign?.brief) {
      return NextResponse.json(
        { error: "Brand name and campaign brief are required." },
        { status: 400 }
      );
    }

    const headers = {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer":
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    };

    // Step 1: Synthesize the image prompt using text LLM
    const promptResponse = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          model:
            process.env.TEXT_MODEL || "anthropic/claude-3.5-sonnet",
          messages: [
            { role: "user", content: buildMasterPrompt(brand, campaign) },
          ],
          max_tokens: 1000,
        }),
      }
    );

    if (!promptResponse.ok) {
      const err = await promptResponse.text();
      return NextResponse.json(
        { error: `Prompt synthesis failed: ${err}` },
        { status: 502 }
      );
    }

    const promptData = await promptResponse.json();
    const synthesizedPrompt = promptData.choices?.[0]?.message?.content;

    if (!synthesizedPrompt) {
      return NextResponse.json(
        { error: "Text model returned an empty response." },
        { status: 502 }
      );
    }

    // Step 2: Generate the image via Gemini through OpenRouter
    // Send the synthesized prompt directly — it's already a detailed
    // image generation prompt crafted by the text model.
    const imageResponse = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          model:
            process.env.IMAGE_MODEL || "google/gemini-2.5-flash-image",
          messages: [
            {
              role: "user",
              content: synthesizedPrompt,
            },
          ],
        }),
      }
    );

    if (!imageResponse.ok) {
      const err = await imageResponse.text();
      return NextResponse.json(
        { error: `Image generation failed: ${err}` },
        { status: 502 }
      );
    }

    const imageData = await imageResponse.json();

    // Log for debugging — visible in terminal / Vercel logs
    console.log(
      "[BrandForge] Image model response keys:",
      JSON.stringify(Object.keys(imageData))
    );
    const msg = imageData.choices?.[0]?.message;
    if (msg) {
      console.log(
        "[BrandForge] message.content type:",
        Array.isArray(msg.content)
          ? `array[${msg.content.length}]`
          : typeof msg.content,
        Array.isArray(msg.content)
          ? msg.content.map((p: Record<string, unknown>) => p.type)
          : ""
      );
    }

    const rawImageUrl = extractImageUrl(imageData);

    // Persist image to Supabase Storage (if configured)
    const imageUrl = await uploadToStorage(rawImageUrl, brand.name);

    return NextResponse.json({ imageUrl, synthesizedPrompt });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractImageUrl(response: any): string {
  const message = response.choices?.[0]?.message;
  if (!message) {
    throw new Error(
      `No message in response. Top-level keys: ${Object.keys(response).join(", ")}`
    );
  }

  const content = message.content;

  // --- Case 1: Multimodal content array ---
  if (Array.isArray(content)) {
    for (const part of content) {
      // OpenAI format: {type: "image_url", image_url: {url: "data:..."}}
      if (part.type === "image_url" && part.image_url?.url) {
        return part.image_url.url;
      }

      // Alt image type: {type: "image", url: "..."}
      if (part.type === "image") {
        const url = part.url || part.image_url?.url;
        if (url) return url;
      }

      // Gemini native (inline_data): {inline_data: {mime_type, data}}
      if (part.inline_data?.data) {
        return `data:${part.inline_data.mime_type || "image/png"};base64,${part.inline_data.data}`;
      }

      // Anthropic format: {source: {type: "base64", media_type, data}}
      if (part.source?.type === "base64" && part.source?.data) {
        return `data:${part.source.media_type || "image/png"};base64,${part.source.data}`;
      }
    }

    // Check text parts for embedded base64 or URLs
    for (const part of content) {
      if (part.type === "text" && typeof part.text === "string") {
        const found = findImageInString(part.text);
        if (found) return found;
      }
    }
  }

  // --- Case 2: Plain string content ---
  if (typeof content === "string") {
    const found = findImageInString(content);
    if (found) return found;
  }

  // --- Case 3: Deep search — scan entire JSON for base64 image data ---
  const responseStr = JSON.stringify(response);
  const deepBase64 = responseStr.match(
    /data:image\/[^;]+;base64,[A-Za-z0-9+/=]{100,}/
  );
  if (deepBase64) return deepBase64[0];

  // Look for raw base64 blob after a mime_type indicator
  const inlineMatch = responseStr.match(
    /"mime_type"\s*:\s*"(image\/[^"]+)"[^}]*"data"\s*:\s*"([A-Za-z0-9+/=]{100,})"/
  );
  if (inlineMatch) {
    return `data:${inlineMatch[1]};base64,${inlineMatch[2]}`;
  }

  // --- Failed: show what we actually received ---
  const preview =
    typeof content === "string"
      ? content.slice(0, 300)
      : JSON.stringify(content)?.slice(0, 300);

  throw new Error(
    `Could not extract image. content type: ${typeof content}, ` +
      `isArray: ${Array.isArray(content)}, preview: ${preview}`
  );
}

function findImageInString(text: string): string | null {
  // Base64 data URI (allow whitespace inside base64 payload)
  const base64Match = text.match(
    /data:image\/[^;]+;base64,[A-Za-z0-9+/=\s]+/
  );
  if (base64Match) return base64Match[0].replace(/\s/g, "");

  // Plain URL pointing to an image
  const urlMatch = text.match(/https?:\/\/[^\s"')\]]+/);
  if (urlMatch) return urlMatch[0];

  return null;
}

/**
 * Upload image to Supabase Storage. Returns the public CDN URL.
 * Falls back to the original URL if Supabase is not configured.
 */
async function uploadToStorage(
  imageUrl: string,
  brandName: string
): Promise<string> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    console.log("[BrandForge] Supabase not configured — returning raw image URL");
    return imageUrl;
  }

  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "ads-public";

  // Convert image to Buffer
  let buffer: Buffer;
  let contentType = "image/png";

  if (imageUrl.startsWith("data:")) {
    // Data URI → Buffer
    const match = imageUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
    if (!match) {
      console.warn("[BrandForge] Malformed data URI — returning raw URL");
      return imageUrl;
    }
    contentType = match[1];
    buffer = Buffer.from(match[2], "base64");
  } else {
    // External URL → fetch → Buffer
    const res = await fetch(imageUrl);
    if (!res.ok) {
      console.warn("[BrandForge] Failed to fetch image URL — returning raw URL");
      return imageUrl;
    }
    contentType = res.headers.get("content-type") || "image/png";
    buffer = Buffer.from(await res.arrayBuffer());
  }

  const slug = brandName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const ext = contentType.split("/")[1] || "png";
  const filename = `${slug}-${Date.now()}.${ext}`;

  const supabase = createSupabaseAdmin();
  const { error } = await supabase.storage
    .from(bucket)
    .upload(filename, buffer, { contentType, upsert: false });

  if (error) {
    console.error("[BrandForge] Supabase upload failed:", error.message);
    return imageUrl;
  }

  const { data: publicData } = supabase.storage
    .from(bucket)
    .getPublicUrl(filename);

  console.log("[BrandForge] Uploaded to Supabase:", publicData.publicUrl);
  return publicData.publicUrl;
}
