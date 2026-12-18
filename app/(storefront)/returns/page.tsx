import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, RotateCcw, ShieldAlert } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { storePolicies } from "@/config/store";
import { returnPolicy } from "@/features/content/policies";

export const metadata: Metadata = {
  title: "Returns & Refunds – Elaris",
  description: "Our 14-day return window, exchange and refund process.",
  alternates: {
    canonical: "/returns"
  }
};

export default function ReturnsPage() {
  const guarantees = [
    {
      icon: RotateCcw,
      label: "Return Window",
      value: `${storePolicies.returns.days} Days`,
      note: "From date of delivery"
    },
    {
      icon: Clock,
      label: "Refund Processing",
      value: storePolicies.returns.refundDays,
      note: "After studio inspection"
    },
    {
      icon: ShieldAlert,
      label: "Defective Items",
      value: `Within ${storePolicies.returns.defectiveHours}h`,
      note: "Priority replacement & pickup"
    }
  ];

  return (
    <div className="container-shell max-w-4xl space-y-10 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Returns & Refunds" }]}
          className="text-xs"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Exchanges &amp; Care
        </p>
        <h1 className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          {returnPolicy.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every Elaris garment includes a {storePolicies.returns.days}-day return and
          size-exchange window so you can shop with complete confidence.
        </p>
      </header>

      <section aria-label="Return policy highlights" className="grid gap-4 sm:grid-cols-3">
        {guarantees.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="space-y-1.5 rounded-[var(--radius-lg)] border border-border bg-surface p-5"
            >
              <Icon size={18} aria-hidden="true" className="text-accent" />
              <p className="pt-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {item.label}
              </p>
              <p className="tabular font-sans text-2xl font-semibold text-foreground">
                {item.value}
              </p>
              <p className="text-xs text-muted-foreground">{item.note}</p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-5">
        {returnPolicy.sections.map((section, index) => (
          <section
            key={section.heading}
            className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-6"
          >
            <p className="tabular text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              0{index + 1}
            </p>
            <h2 className="text-base font-semibold text-foreground">
              {section.heading}
            </h2>
            <p className="text-sm leading-7 text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>

      <section
        aria-labelledby="start-return-heading"
        className="flex flex-col justify-between gap-5 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:flex-row sm:items-center sm:p-7"
      >
        <div className="space-y-1.5">
          <h2 id="start-return-heading" className="text-base font-semibold text-foreground">
            Ready to start a return?
          </h2>
          <p className="text-sm text-muted-foreground">
            Signed-in customers can request a return or size exchange directly from
            Account → Orders.
          </p>
        </div>
        <Button asChild variant="primary" size="md" className="shrink-0">
          <Link href="/account/orders">
            <span>Go to my orders</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </Button>
      </section>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <Button asChild variant="outline" size="md">
          <Link href="/faq">View FAQ</Link>
        </Button>
        <Button asChild variant="ghost" size="md">
          <Link href="/contact">Contact support</Link>
        </Button>
      </div>
    </div>
  );
}
