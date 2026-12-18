import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, PackageSearch, RotateCcw, Truck } from "lucide-react";
import { FaqAccordion } from "@/components/content/faq-accordion";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { faqItems } from "@/features/content/policies";

export const metadata: Metadata = {
  title: "FAQ – Elaris",
  description: "Answers to common questions about orders, delivery, returns, and products.",
  alternates: {
    canonical: "/faq"
  }
};

const QUICK_LINKS = [
  {
    href: "/shipping",
    icon: Truck,
    title: "Shipping policy",
    copy: "Delivery windows, fees, and nationwide coverage"
  },
  {
    href: "/returns",
    icon: RotateCcw,
    title: "Returns & refunds",
    copy: "14-day return window and refund timelines"
  },
  {
    href: "/track",
    icon: PackageSearch,
    title: "Track your order",
    copy: "Live fulfillment and courier updates"
  }
];

export default function FAQPage() {
  return (
    <div className="container-shell max-w-4xl space-y-10 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "FAQ" }]}
          className="text-xs"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Client Help
        </p>
        <h1 className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          Frequently Asked Questions
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Cannot find what you need?{" "}
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] items-center font-semibold text-foreground underline underline-offset-4 hover:text-accent"
          >
            Contact client services
          </Link>{" "}
          and our team will respond within 24 hours.
        </p>
      </header>

      <FaqAccordion items={faqItems} />

      <section aria-label="Helpful guides" className="grid gap-4 border-t border-border pt-8 sm:grid-cols-3">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex min-h-[44px] flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 transition-colors hover:border-border-strong"
            >
              <div className="space-y-2">
                <Icon size={18} aria-hidden="true" className="text-accent" />
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.copy}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground group-hover:text-accent">
                <span>Read more</span>
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
