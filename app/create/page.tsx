"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Check,
  Loader2,
  AlertCircle,
  Download,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

// --- Types ---

type BrandData = {
  name: string;
  industry: string;
  tone: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl: string;
  guidelines: string;
};

type CampaignData = {
  brief: string;
  aspectRatio: string;
};

type GenerationResult = {
  imageUrl: string;
  synthesizedPrompt: string;
};

// --- Constants ---

const INDUSTRIES = [
  "Technology",
  "Fintech",
  "Crypto / Web3",
  "E-commerce",
  "Healthcare",
  "Education",
  "Food & Beverage",
  "Fashion",
  "Real Estate",
  "SaaS",
  "Agency",
  "Other",
];

const TONES = [
  "Professional",
  "Playful",
  "Bold",
  "Minimal",
  "Luxury",
  "Friendly",
  "Edgy",
  "Corporate",
];

const ASPECT_RATIOS = [
  { value: "1:1", label: "1:1 Square" },
  { value: "16:9", label: "16:9 Landscape" },
  { value: "9:16", label: "9:16 Story" },
  { value: "4:5", label: "4:5 Portrait" },
];

const STORAGE_KEY = "brandforge_brand";

const DEFAULT_BRAND: BrandData = {
  name: "",
  industry: "",
  tone: "Professional",
  primaryColor: "#000000",
  secondaryColor: "#ffffff",
  accentColor: "#3b82f6",
  logoUrl: "",
  guidelines: "",
};

// --- Stepper ---

const STEPS = ["Brand", "Campaign", "Result"] as const;

function Stepper({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {STEPS.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          {i > 0 && (
            <div
              className={cn(
                "h-px w-6 sm:w-10",
                current > i ? "bg-foreground" : "bg-border"
              )}
            />
          )}
          <div className="flex items-center gap-1.5">
            <div
              className={cn(
                "w-6 h-6 flex items-center justify-center text-[10px] font-medium transition-colors",
                current > i + 1
                  ? "bg-foreground text-background"
                  : current === i + 1
                    ? "border border-foreground text-foreground"
                    : "border border-border text-muted-foreground"
              )}
            >
              {current > i + 1 ? <Check className="size-3" /> : i + 1}
            </div>
            <span
              className={cn(
                "text-xs hidden sm:inline",
                current === i + 1
                  ? "font-medium text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// --- Color Picker ---

function ColorPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <label className="flex items-center gap-1.5 border border-input px-1.5 py-1 cursor-pointer hover:border-foreground/20 transition-colors">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-6 h-6 cursor-pointer border-0 p-0 bg-transparent [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-0"
        />
        <span className="text-[10px] font-mono text-muted-foreground uppercase">
          {value}
        </span>
      </label>
    </div>
  );
}

// --- Main Page ---

export default function CreatePage() {
  const [step, setStep] = useState(1);
  const [brand, setBrand] = useState<BrandData>(DEFAULT_BRAND);
  const [campaign, setCampaign] = useState<CampaignData>({
    brief: "",
    aspectRatio: "1:1",
  });
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load saved brand on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setBrand(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const updateBrand = (updates: Partial<BrandData>) => {
    const updated = { ...brand, ...updates };
    setBrand(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const handleGenerate = async () => {
    setStep(3);
    setIsGenerating(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand, campaign }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!result?.imageUrl) return;
    const fileName = `${brand.name.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase() || "ad"}-${Date.now()}.png`;

    try {
      const res = await fetch(result.imageUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(result.imageUrl, "_blank");
    }
  };

  return (
    <main className="min-h-screen py-6 px-4">
      <div className="max-w-xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/">← Back</Link>
          </Button>
          <span className="text-xs font-medium">BrandForge AI</span>
          <div className="w-16" />
        </div>

        <Stepper current={step} />

        {/* Step 1: Brand Identity */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Brand Identity</CardTitle>
              <CardDescription>
                Tell us about your brand so AI can generate on-brand ads.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="name">Brand Name</Label>
                <Input
                  id="name"
                  placeholder="Acme Inc."
                  value={brand.name}
                  onChange={(e) => updateBrand({ name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Industry</Label>
                  <Select
                    value={brand.industry}
                    onValueChange={(v) => updateBrand({ industry: v })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDUSTRIES.map((ind) => (
                        <SelectItem key={ind} value={ind}>
                          {ind}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Brand Tone</Label>
                  <Select
                    value={brand.tone}
                    onValueChange={(v) => updateBrand({ tone: v })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select tone" />
                    </SelectTrigger>
                    <SelectContent>
                      {TONES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Brand Colors</Label>
                <div className="grid grid-cols-3 gap-3">
                  <ColorPicker
                    label="Primary"
                    value={brand.primaryColor}
                    onChange={(v) => updateBrand({ primaryColor: v })}
                  />
                  <ColorPicker
                    label="Secondary"
                    value={brand.secondaryColor}
                    onChange={(v) => updateBrand({ secondaryColor: v })}
                  />
                  <ColorPicker
                    label="Accent"
                    value={brand.accentColor}
                    onChange={(v) => updateBrand({ accentColor: v })}
                  />
                </div>
                <div className="flex h-2 overflow-hidden mt-2">
                  <div
                    className="flex-1"
                    style={{ backgroundColor: brand.primaryColor }}
                  />
                  <div
                    className="flex-1"
                    style={{ backgroundColor: brand.secondaryColor }}
                  />
                  <div
                    className="flex-1"
                    style={{ backgroundColor: brand.accentColor }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="logoUrl">
                  Logo URL{" "}
                  <span className="text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Input
                  id="logoUrl"
                  placeholder="https://example.com/logo.png"
                  value={brand.logoUrl}
                  onChange={(e) => updateBrand({ logoUrl: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="guidelines">
                  Brand Guidelines{" "}
                  <span className="text-muted-foreground font-normal">
                    (optional)
                  </span>
                </Label>
                <Textarea
                  id="guidelines"
                  placeholder="Describe your brand's visual style, dos and don'ts, target audience..."
                  value={brand.guidelines}
                  onChange={(e) =>
                    updateBrand({ guidelines: e.target.value })
                  }
                />
              </div>
            </CardContent>
            <CardFooter className="justify-end">
              <Button
                onClick={() => setStep(2)}
                disabled={!brand.name.trim()}
              >
                Continue
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* Step 2: Campaign Brief */}
        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Campaign Brief</CardTitle>
              <CardDescription>
                Describe the ad you want. Be specific about the message,
                audience, and visuals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="brief">Campaign Brief</Label>
                <Textarea
                  id="brief"
                  placeholder={`Example: Launch campaign for our new mobile banking app. Target: tech-savvy millennials aged 25-35. Highlight speed, security, and simplicity. Headline: "Banking at the Speed of Life". Include a "Download Now" call-to-action.`}
                  value={campaign.brief}
                  onChange={(e) =>
                    setCampaign({ ...campaign, brief: e.target.value })
                  }
                  className="min-h-32"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Aspect Ratio</Label>
                <Select
                  value={campaign.aspectRatio}
                  onValueChange={(v) =>
                    setCampaign({ ...campaign, aspectRatio: v })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASPECT_RATIOS.map((ar) => (
                      <SelectItem key={ar.value} value={ar.value}>
                        {ar.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
            <CardFooter className="justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={!campaign.brief.trim()}
              >
                <Sparkles className="size-3.5" data-icon="inline-start" />
                Generate Ad
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* Step 3: Loading */}
        {step === 3 && isGenerating && (
          <Card>
            <CardContent className="py-16">
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
                <div className="text-center">
                  <p className="text-sm font-medium">
                    Generating your ad...
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    This usually takes 15&ndash;30 seconds.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Error */}
        {step === 3 && !isGenerating && error && (
          <Card>
            <CardContent className="py-12">
              <div className="flex flex-col items-center gap-3 text-center">
                <AlertCircle className="size-6 text-destructive" />
                <div>
                  <p className="text-sm font-medium">Generation failed</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                    {error}
                  </p>
                </div>
                <div className="flex gap-2 mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStep(2)}
                  >
                    Edit Brief
                  </Button>
                  <Button size="sm" onClick={handleGenerate}>
                    Try Again
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Result */}
        {step === 3 && !isGenerating && !error && result && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Your Ad</CardTitle>
                  <Badge variant="secondary">Generated</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="border border-border overflow-hidden bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.imageUrl}
                    alt={`Generated ad for ${brand.name}`}
                    className="w-full h-auto"
                  />
                </div>
              </CardContent>
              <CardFooter className="flex-wrap gap-2">
                <Button size="sm" onClick={handleDownload}>
                  <Download
                    className="size-3.5"
                    data-icon="inline-start"
                  />
                  Download
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGenerate}
                >
                  Regenerate
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStep(2);
                    setResult(null);
                  }}
                >
                  New Campaign
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStep(1);
                    setResult(null);
                  }}
                >
                  Start Over
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardContent>
                <details>
                  <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground transition-colors select-none">
                    View synthesized prompt
                  </summary>
                  <pre className="mt-3 text-[10px] text-muted-foreground whitespace-pre-wrap bg-muted p-3 leading-relaxed">
                    {result.synthesizedPrompt}
                  </pre>
                </details>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </main>
  );
}
