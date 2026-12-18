import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Feather, ShieldCheck, Sparkles } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { storePolicies } from "@/config/store";
import { formatMoney } from "@/lib/utils/money";

export const metadata: Metadata = {
  title: "About Elaris – Wear Your Story",
  description:
    "Elaris is a premium single-brand clothing store built around timeless design, responsible materials, and a direct relationship with our customers.",
  alternates: {
    canonical: "/about"
  }
};

const VALUES = [
  {
    icon: Feather,
    heading: "Responsible materials",
    body: "We source organic combed cotton, breathable linen weaves, and durable blends selected for longevity, drape, and warm-climate comfort."
  },
  {
    icon: Sparkles,
    heading: "Direct to you",
    body: "No department store markups and no middlemen. We design, refine patterns, and ship directly from our Dhaka studio to your door."
  },
  {
    icon: ShieldCheck,
    heading: "Made to last",
    body: `Reinforced seams, colourfast dyes, and pre-washed finishes backed by a ${storePolicies.returns.days}-day return and size-exchange guarantee.`
  }
];

export default function AboutPage() {
  const pillars = [
    { label: "Founded in Dhaka", value: "2023" },
    { label: "Easy return window", value: `${storePolicies.returns.days} Days` },
    {
      label: "Free delivery from",
      value: formatMoney(storePolicies.shipping.freeThreshold * 100)
    }
  ];

  return (
    <div className="container-shell max-w-4xl space-y-12 py-8 sm:py-12">
      <header className="space-y-4 border-b border-border pb-8">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "About" }]}
          className="text-xs"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          The Atelier
        </p>
        <h1 className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          More Than Clothing. Wear Your Story.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Elaris was founded on a quiet conviction: everyday garments should feel
          intentional. Not fast, not disposable. Each silhouette is cut to earn a
          permanent place in your wardrobe across years, not seasons.
        </p>
      </header>

      <section aria-label="Studio commitments" className="grid gap-4 sm:grid-cols-3">
        {pillars.map((pillar) => (
          <div
            key={pillar.label}
            className="rounded-[var(--radius-lg)] border border-border bg-surface p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {pillar.label}
            </p>
            <p className="tabular font-sans mt-2 text-2xl font-semibold text-foreground sm:text-3xl">
              {pillar.value}
            </p>
          </div>
        ))}
      </section>

      <section aria-labelledby="values-heading" className="space-y-5">
        <h2
          id="values-heading"
          className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground sm:text-3xl"
        >
          What Guides Every Cut
        </h2>
        <div className="grid gap-5 sm:grid-cols-3">
          {VALUES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.heading}
                className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-accent">
                  <Icon size={18} aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  {item.heading}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="story-heading"
        className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8"
      >
        <h2
          id="story-heading"
          className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground sm:text-3xl"
        >
          The Story
        </h2>
        <p className="text-sm leading-7 text-muted-foreground">
          Elaris started in Dhaka in 2023 out of frustration with a market split between
          trend-chasing fast fashion and uninspired basics. Our founding textile team set
          out to prove that a focused, single-brand house can compete on fabric handfeel,
          fit precision, and transparent pricing rather than volume.
        </p>
        <p className="text-sm leading-7 text-muted-foreground">
          Today our collection spans tailored shirts, breathable dresses, structured
          trousers, and understated accessories. Every release expands deliberately—we never
          add a garment unless it genuinely elevates the wardrobe.
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-8">
        <Button asChild variant="primary" size="lg">
          <Link href="/shop">
            <span>Shop the collection</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/contact">Get in touch</Link>
        </Button>
      </div>
    </div>
  );
}
