import Link from "next/link";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "BrandForge AI",
  description: "Generate brand-consistent ads in seconds with AI.",
};

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="flex flex-col items-center justify-center min-h-[80vh] px-4 text-center">
        <Badge variant="secondary" className="mb-4">
          AI-Powered Ad Generation
        </Badge>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-3">
          BrandForge AI
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-md mb-2">
          Brand-consistent ads in 30 seconds.
        </p>
        <p className="text-xs text-muted-foreground max-w-lg mb-8">
          Describe your brand and campaign &mdash; AI handles the rest. No
          design skills needed.
        </p>
        <Button size="lg" asChild>
          <Link href="/create">Start Creating</Link>
        </Button>
      </section>

      {/* How It Works */}
      <section className="max-w-3xl mx-auto px-4 pb-16">
        <h2 className="text-xs font-semibold text-center mb-8 text-muted-foreground uppercase tracking-wider">
          How it works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: 1,
              title: "Set Up Brand",
              desc: "Add your colors, tone, industry, and brand guidelines.",
            },
            {
              step: 2,
              title: "Describe Campaign",
              desc: "Write a brief for the ad you want to generate.",
            },
            {
              step: 3,
              title: "Get Your Ad",
              desc: "AI generates a brand-consistent ad, ready to download.",
            },
          ].map(({ step, title, desc }) => (
            <Card key={step}>
              <CardContent>
                <div className="w-6 h-6 bg-foreground text-background flex items-center justify-center text-xs font-medium mb-3">
                  {step}
                </div>
                <div className="text-sm font-medium mb-1">{title}</div>
                <p className="text-muted-foreground">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
