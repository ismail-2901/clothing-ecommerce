import type { Metadata } from "next";
import Link from "next/link";
import { Clock, MapPin, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { storePolicies } from "@/config/store";
import { shippingPolicy } from "@/features/content/policies";
import { formatMoney } from "@/lib/utils/money";

export const metadata: Metadata = {
  title: "Shipping Policy – Elaris",
  description: "Delivery times, fees, and shipping information for Elaris orders.",
  alternates: {
    canonical: "/shipping"
  }
};

export default function ShippingPage() {
  const highlights = [
    {
      icon: Truck,
      label: "Dhaka Metro",
      value: storePolicies.shipping.dhakaDays,
      note: `${formatMoney(storePolicies.shipping.insideDhakaFee * 100)} standard fee`
    },
    {
      icon: MapPin,
      label: "Nationwide",
      value: storePolicies.shipping.outsideDhakaDays,
      note: `${formatMoney(storePolicies.shipping.outsideDhakaFee * 100)} standard fee`
    },
    {
      icon: Clock,
      label: "Free Delivery",
      value: storePolicies.shipping.freeDeliveryShort,
      note: `Or apply code ${storePolicies.shipping.freeShippingCode}`
    }
  ];

  return (
    <div className="container-shell max-w-4xl space-y-10 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Shipping Policy" }]}
          className="text-xs"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Delivery &amp; Fulfillment
        </p>
        <h1 className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          {shippingPolicy.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Orders placed before {storePolicies.shipping.dispatchCutoff} leave our Dhaka
          studio the same business day with transparent courier tracking.
        </p>
      </header>

      <section aria-label="Shipping highlights" className="grid gap-4 sm:grid-cols-3">
        {highlights.map((item) => {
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
              <p className="tabular text-xs text-muted-foreground">{item.note}</p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-5">
        {shippingPolicy.sections.map((section, index) => (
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

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <Button asChild variant="primary" size="md">
          <Link href="/track">Track your order</Link>
        </Button>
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
