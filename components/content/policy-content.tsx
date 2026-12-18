import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";

export type PolicySection = {
  heading: string;
  paragraphs: string[];
};

export type PolicyContentProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  lastUpdated?: string;
  breadcrumbs?: BreadcrumbItem[];
  sections?: PolicySection[];
};

const DEFAULT_SECTIONS: PolicySection[] = [
  {
    heading: "Store Commitment",
    paragraphs: [
      "Elaris maintains clear operational policies covering order fulfillment, customer privacy, and fair service across Bangladesh."
    ]
  }
];

export function PolicyContent({
  title,
  eyebrow = "Legal & Governance",
  description,
  lastUpdated,
  breadcrumbs,
  sections = DEFAULT_SECTIONS
}: PolicyContentProps) {
  const navItems: BreadcrumbItem[] = breadcrumbs ?? [
    { label: "Home", href: "/" },
    { label: title }
  ];

  return (
    <div className="container-shell max-w-4xl space-y-10 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs items={navItems} className="text-xs" />
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {eyebrow}
          </p>
          {lastUpdated && (
            <Badge variant="outline" className="tabular">
              Updated {lastUpdated}
            </Badge>
          )}
        </div>
        <h1 className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </header>

      <div className="grid gap-5">
        {sections.map((section, index) => (
          <section
            key={section.heading}
            className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-6"
          >
            <p className="tabular text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {String(index + 1).padStart(2, "0")}
            </p>
            <h2 className="text-base font-semibold text-foreground">
              {section.heading}
            </h2>
            <div className="space-y-3">
              {section.paragraphs.map((paragraph, pIdx) => (
                <p
                  key={`${section.heading}-${pIdx}`}
                  className="text-sm leading-7 text-muted-foreground"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <Button asChild variant="outline" size="md">
          <Link href="/contact">Contact support</Link>
        </Button>
        <Button asChild variant="ghost" size="md">
          <Link href="/faq">View FAQ</Link>
        </Button>
        <Button asChild variant="ghost" size="md">
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    </div>
  );
}
