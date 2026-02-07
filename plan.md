# BrandForge AI — Ideation & Validation

## The Core Idea

A **single-workflow AI ad generator** where brands upload their identity (colors, logo, guidelines) and describe a campaign goal — and get a ready-to-use ad image in seconds.

**Not** an agentic system. **Not** a multi-step complex pipeline. Just:

```
Brand Context + Campaign Brief → AI Prompt Engineering → Image Generation → Ad Output
```

---

## Why This Has Legs

**The problem is real.** Small-to-mid companies, especially in MENA/crypto/fintech, spend $500–$2,000 per ad creative through agencies or freelancers, wait 3–5 days, and go through 2–3 revision cycles. A solo marketer at a startup might need 10 variants for A/B testing — that's either expensive or they settle for Canva templates that look generic.

**The timing is right.** Gemini's image generation with text rendering has gotten significantly better, which was historically the weakest point of AI-generated ads (mangled text on images). This is the unlock that makes this viable now.

**The moat question:** Honestly, at the MVP stage there's no moat — and that's fine. The moat builds over time through prompt engineering quality (your prompts produce better ads than competitors), brand memory (stored brand contexts that improve over time), and template intelligence (learning which ad structures convert for which industries).

---

## Validation Before Building

Before writing a line of code, I'd validate three assumptions:

**Assumption 1: People will trust AI-generated ads enough to use them.**
- Test: Create 5 ads manually using Gemini image gen with this exact workflow (you as the human prompt engineer). Post them in relevant communities (indie hackers, crypto marketing groups, Dubai startup circles). Ask: "Would you run this ad?" The responses tell you everything.

**Assumption 2: The output quality is consistently good enough.**
- Test: Run 20 generations with different brand contexts. What's the hit rate? If 7/10 are usable, that's viable. If 3/10, you need more prompt engineering work before building UI.

**Assumption 3: People will pay for this.**
- Test: A simple landing page with "Generate brand-consistent ads in 30 seconds" — collect emails. If you can get 100 signups in a week from targeted channels, you have signal.

---

## MVP Architecture

Here's the plan — deliberately simple:

```
┌─────────────────────────────────────────────────┐
│                   Next.js App                    │
│                                                  │
│  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │
│  │  Brand    │  │ Campaign │  │   Ad Output   │  │
│  │  Setup    │→ │  Brief   │→ │   Display     │  │
│  │  Form     │  │  Input   │  │   + Download  │  │
│  └──────────┘  └──────────┘  └───────────────┘  │
│                                                  │
│  ┌──────────────────────────────────────────┐    │
│  │         API Route: /api/generate         │    │
│  │                                          │    │
│  │  Step 1: OpenRouter → GPT/Claude         │    │
│  │          (Generate image prompt)          │    │
│  │                                          │    │
│  │  Step 2: OpenRouter → Gemini Image       │    │
│  │          (Generate the ad)               │    │
│  │                                          │    │
│  └──────────────────────────────────────────┘    │
└─────────────────────────────────────────────────┘
```

### The Two-Step Workflow (Non-Agentic)

**Step 1 — Prompt Synthesis (Text LLM via OpenRouter)**

Takes the brand context + campaign input and produces a precise image generation prompt. This is where the intelligence lives.

**Step 2 — Image Generation (Gemini via OpenRouter)**

Takes the synthesized prompt + brand colors + logo reference and generates the final ad image.

That's it. Two API calls. No loops, no agents, no retries in the MVP.

---

### Data Model (Keep it Minimal)

```
Brand {
  id
  name
  primaryColor
  secondaryColor
  accentColor
  logoUrl        // uploaded to S3/Cloudflare R2
  guidelines     // free text or extracted from PDF
  tone           // e.g., "professional", "playful", "bold"
  industry       // e.g., "fintech", "crypto", "ecommerce"
}

Generation {
  id
  brandId
  campaignBrief  // user's text input or PDF-extracted text
  synthesizedPrompt  // what Step 1 produced (valuable to store)
  outputImageUrl
  createdAt
}
```

No auth in v0. Just localStorage or a simple session. Add auth when you have users who want to save brands.

---

### The Master Prompt (The Secret Sauce)

This is the most important part of the entire system. Here's a starting structure:

```
You are an expert advertising creative director. Generate a detailed
image generation prompt for an ad creative.

BRAND CONTEXT:
- Brand Name: {{brandName}}
- Industry: {{industry}}
- Primary Color: {{primaryColor}}
- Secondary Color: {{secondaryColor}}
- Accent Color: {{accentColor}}
- Brand Tone: {{brandTone}}
- Brand Guidelines: {{guidelines}}

CAMPAIGN BRIEF:
{{campaignBrief}}

REQUIREMENTS:
- The image must be a single, complete ad creative
- Incorporate the brand colors naturally into the composition
- Include headline text that is clear, bold, and readable
- The style should match the brand tone
- Aspect ratio: {{aspectRatio}}
- Do NOT include the brand logo (it will be overlaid separately)

OUTPUT: Return ONLY the image generation prompt, nothing else.
The prompt should be detailed, specifying composition, colors,
typography style, mood, and subject matter.
```

**Key decision:** Don't try to generate the logo inside the AI image. Logos get destroyed by image models. Instead, overlay the logo programmatically on the frontend using canvas or server-side with Sharp. This alone will save you weeks of frustration.

---

### Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | Next.js 14+ (App Router) | You know it, it's fast |
| Language | TypeScript | Obviously |
| AI Gateway | OpenRouter | Single API for both text + image models |
| Text Model | Claude Sonnet or GPT-4o (via OpenRouter) | For prompt synthesis |
| Image Model | Gemini 2.0 Flash (via OpenRouter) | Best text-in-image right now |
| File Upload | Cloudflare R2 or Vercel Blob | Logo + PDF storage |
| PDF Parsing | pdf-parse (npm) | Extract text from campaign briefs |
| Image Compositing | Sharp (server-side) | Logo overlay on generated images |
| Styling | Tailwind | Fast UI |
| State | React state + localStorage | No DB in v0 |

---

### Page Structure

```
/                    → Landing + quick demo
/create              → Brand setup (colors, logo, guidelines)
/create/generate     → Campaign brief input + generation
/create/result       → Output display + download + regenerate
```

Three screens. That's the whole app.

---

### What to Skip in MVP

- User auth
- Database (use localStorage)
- Multiple ad formats/sizes
- Batch generation
- Brand templates library
- Revision/editing tools
- Payment/billing
- Team features

All of these are v2+ features. Ship the core loop first.

---

### Cost Estimate Per Generation

| Step | Model | Estimated Cost |
|------|-------|---------------|
| Prompt Synthesis | Claude Sonnet | ~$0.003–0.01 |
| Image Generation | Gemini Flash | ~$0.02–0.04 |
| **Total per ad** | | **~$0.03–0.05** |

At $0.05/generation, you could offer 20 free generations and charge $9.99/month for 200 generations. That's $0.05 cost vs $0.05 revenue per generation at the floor — margins improve with volume pricing.

---

### Timeline

| Phase | What | Duration |
|-------|------|----------|
| Week 1 | Prompt engineering — nail the master prompt with 20+ test runs | 3-4 days |
| Week 1-2 | Build the 3-screen UI + API routes | 3-4 days |
| Week 2 | Logo overlay + PDF upload + polish | 2-3 days |
| Week 2 | Deploy + share for feedback | 1 day |

**~2 weeks to a working MVP.**

---

Want me to scaffold the Next.js project with the API routes and master prompt wired up? I can get the core generation pipeline working so you can start testing prompt quality immediately.


## Environment Variables

Here's everything you need in your `.env.local` (and Vercel dashboard):

```bash
# ============================================
# BrandForge AI — Environment Variables
# ============================================

# --- OpenRouter ---
OPENROUTER_API_KEY=sk-or-v1-xxxxxxxxxxxxxxxxxxxx
# Get from: https://openrouter.ai/keys

# Models (store as env vars so you can swap without redeploying)
TEXT_MODEL=anthropic/claude-sonnet-4-20250514
IMAGE_MODEL=google/gemini-2.0-flash-exp:free
# Check OpenRouter model list — Gemini image model ID may vary

# --- Supabase ---
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxxx
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxxxx
# Get all three from: Supabase Dashboard → Settings → API

# --- Supabase Storage ---
SUPABASE_STORAGE_BUCKET_LOGOS=brand-logos
SUPABASE_STORAGE_BUCKET_ADS=generated-ads
# You'll create these two buckets in the Supabase dashboard

# --- App Config ---
NEXT_PUBLIC_APP_URL=http://localhost:3000
# On Vercel: https://brandforge.vercel.app (or your domain)

# --- Optional: Rate Limiting (v1+) ---
# RATE_LIMIT_PER_HOUR=20
```

### Supabase Setup Checklist

**Storage Buckets** (create in Supabase Dashboard → Storage):

| Bucket | Public | Purpose |
|--------|--------|---------|
| `brand-logos` | ✅ Yes | User-uploaded logos, need CDN URLs for rendering |
| `generated-ads` | ✅ Yes | AI-generated ad images, need CDN URLs for display/download |

Both public so you get instant CDN URLs in the format:
```
https://<project>.supabase.co/storage/v1/object/public/brand-logos/<filename>
https://<project>.supabase.co/storage/v1/object/public/generated-ads/<filename>
```

**Database Tables** (run in Supabase SQL Editor):

```sql
-- Brands table
create table brands (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  primary_color text not null default '#000000',
  secondary_color text default '#FFFFFF',
  accent_color text,
  logo_url text,
  guidelines text,
  tone text default 'professional',
  industry text,
  created_at timestamptz default now()
);

-- Generations table
create table generations (
  id uuid default gen_random_uuid() primary key,
  brand_id uuid references brands(id) on delete cascade,
  campaign_brief text not null,
  synthesized_prompt text,
  output_image_url text,
  aspect_ratio text default '1:1',
  created_at timestamptz default now()
);

-- Enable RLS but keep it open for MVP (no auth)
alter table brands enable row level security;
alter table generations enable row level security;

-- Open policies for MVP (replace with auth-based policies later)
create policy "Allow all on brands" on brands for all using (true) with check (true);
create policy "Allow all on generations" on generations for all using (true) with check (true);
```

### Vercel-Specific Notes

In your Vercel project settings (Settings → Environment Variables), add every variable **except** `NEXT_PUBLIC_APP_URL` — set that to your actual deployment URL. The two `NEXT_PUBLIC_` prefixed vars are exposed to the browser (needed for Supabase client-side SDK). Everything else stays server-side only.

**Important:** `SUPABASE_SERVICE_ROLE_KEY` should **only** be used in API routes (server-side). Never import it in client components. The anon key handles client-side uploads with bucket policies.