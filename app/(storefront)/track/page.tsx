import type { Metadata } from "next";
import Link from "next/link";
import { Clock, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { OrderTrackLookupForm } from "@/components/checkout/order-tracking-ui";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { storePolicies } from "@/config/store";

export const metadata: Metadata = {
  title: "Track Order – Elaris",
  description:
    "Track your Elaris shipment in real time across Dhaka and nationwide Bangladesh."
};

export default function TrackPage() {
  return (
    <div className="container-shell max-w-4xl space-y-8 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Track Order" }]}
          className="text-xs"
        />
        <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
          Track Your Order
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
          Enter the order number from your confirmation screen or email to view
          live fulfillment progress and print your receipt.
        </p>
      </header>

      <section
        aria-labelledby="lookup-heading"
        className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-8"
      >
        <div className="space-y-1">
          <h2 id="lookup-heading" className="text-base font-semibold text-foreground">
            Order lookup
          </h2>
          <p className="text-xs text-muted-foreground">
            Works for both guest checkouts and registered accounts.
          </p>
        </div>

        <OrderTrackLookupForm />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>Signed in with an Elaris account?</span>
          <Button asChild variant="outline" size="sm">
            <Link href="/account/orders">View order history</Link>
          </Button>
        </div>
      </section>

      <section
        aria-label="Delivery timelines"
        className="grid gap-4 sm:grid-cols-3"
      >
        <div className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <Clock size={18} aria-hidden="true" className="text-accent" />
          <h3 className="text-sm font-semibold text-foreground">Same-Day Dispatch</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Orders confirmed before {storePolicies.shipping.dispatchCutoff} leave
            our Dhaka studio the same business day.
          </p>
        </div>

        <div className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <Truck size={18} aria-hidden="true" className="text-accent" />
          <h3 className="text-sm font-semibold text-foreground">
            Nationwide Coverage
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Inside Dhaka: {storePolicies.shipping.dhakaDays}. Outside Dhaka:{" "}
            {storePolicies.shipping.outsideDhakaDays}.
          </p>
        </div>

        <div className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <PackageCheck size={18} aria-hidden="true" className="text-accent" />
          <h3 className="text-sm font-semibold text-foreground">
            {storePolicies.returns.days}-Day Easy Exchange
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Need a different size after delivery? Enjoy{" "}
            {storePolicies.returns.description.toLowerCase()} with courier pickup.
          </p>
        </div>
      </section>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck size={14} aria-hidden="true" className="shrink-0 text-foreground" />
        <span>
          Public tracking displays shipment progress without exposing personal contact details.
        </span>
      </p>
    </div>
  );
}
