export type BrandContext = {
  name: string;
  industry: string;
  tone: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  guidelines: string;
};

export type CampaignInput = {
  brief: string;
  aspectRatio: string;
};

export function buildMasterPrompt(
  brand: BrandContext,
  campaign: CampaignInput
): string {
  return `You are an expert advertising creative director. Generate a detailed image generation prompt for an ad creative.

BRAND CONTEXT:
- Brand Name: ${brand.name}
- Industry: ${brand.industry || "General"}
- Primary Color: ${brand.primaryColor}
- Secondary Color: ${brand.secondaryColor}
- Accent Color: ${brand.accentColor}
- Brand Tone: ${brand.tone}
- Brand Guidelines: ${brand.guidelines || "None provided"}

CAMPAIGN BRIEF:
${campaign.brief}

REQUIREMENTS:
- The image must be a single, complete ad creative
- Incorporate the brand colors naturally into the composition
- Include headline text that is clear, bold, and readable
- The style should match the brand tone
- Aspect ratio: ${campaign.aspectRatio}
- Do NOT include the brand logo (it will be overlaid separately)

OUTPUT: Return ONLY the image generation prompt, nothing else.
The prompt should be detailed, specifying composition, colors, typography style, mood, and subject matter.`;
}
