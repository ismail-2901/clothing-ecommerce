"use client";

import { ArrowRight, Banknote, Lock, ShieldCheck, Truck, Wallet } from "lucide-react";
import { CheckoutAccordionCard } from "@/components/checkout/checkout-accordion-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Radio } from "@/components/ui/radio";
import { storePolicies } from "@/config/store";
import { isInsideDhaka } from "@/lib/checkout/bd-locations";
import type {
  CheckoutDeliverySpeed,
  CheckoutPaymentMethod
} from "@/lib/checkout/checkout-session";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "@/lib/utils/money";

export type CheckoutDeliveryStepProps = {
  isOpen: boolean;
  isComplete: boolean;
  district: string;
  shippingFeeMinor: number;
  deliverySpeed: CheckoutDeliverySpeed;
  onToggle: () => void;
  onSelectSpeed: (speed: CheckoutDeliverySpeed) => void;
  onContinue: () => void;
};

export function CheckoutDeliveryStep({
  isOpen,
  isComplete,
  district,
  shippingFeeMinor,
  deliverySpeed,
  onToggle,
  onSelectSpeed,
  onContinue
}: CheckoutDeliveryStepProps) {
  const dhaka = isInsideDhaka(district);
  const etaLabel = dhaka
    ? storePolicies.shipping.dhakaDays
    : storePolicies.shipping.outsideDhakaDays;
  const feeLabel =
    shippingFeeMinor === 0 ? "Complimentary" : formatMoney(shippingFeeMinor);

  return (
    <CheckoutAccordionCard
      stepNumber={3}
      title="Delivery Speed"
      summary={
        <>
          Standard Delivery ({etaLabel}) ·{" "}
          <span className="tabular font-medium text-foreground">{feeLabel}</span>
        </>
      }
      isOpen={isOpen}
      isComplete={isComplete}
      testId="checkout-step-delivery"
      onToggle={onToggle}
    >
      <fieldset className="space-y-3">
        <legend className="sr-only">Choose delivery speed</legend>

        <div className="rounded-[var(--radius-md)] border border-border-strong bg-background/60 p-3">
          <div className="flex items-start justify-between gap-3">
            <Radio
              name="deliverySpeed"
              value="STANDARD"
              checked={deliverySpeed === "STANDARD"}
              onChange={() => onSelectSpeed("STANDARD")}
              className="p-1"
              label={
                <span className="inline-flex flex-wrap items-center gap-2">
                  <Truck size={15} aria-hidden="true" className="text-accent" />
                  <span>
                    Standard Courier ({dhaka ? "Inside Dhaka" : "Outside Dhaka"})
                  </span>
                  <Badge variant="success">{etaLabel}</Badge>
                </span>
              }
              description={`Orders placed before ${storePolicies.shipping.dispatchCutoff} dispatch the same business day. ${storePolicies.shipping.freeDeliveryText}.`}
            />
            <span className="tabular shrink-0 pt-1 text-sm font-semibold text-foreground">
              {feeLabel}
            </span>
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-border bg-muted/40 p-3 opacity-70">
          <Radio
            name="deliverySpeed"
            value="EXPRESS"
            checked={deliverySpeed === "EXPRESS"}
            disabled
            onChange={() => onSelectSpeed("EXPRESS")}
            className="p-1"
            label={
              <span className="inline-flex flex-wrap items-center gap-2">
                <span>Express Same-Day Courier (Dhaka Metro)</span>
                <Badge variant="outline">Coming Soon</Badge>
              </span>
            }
            description="Priority doorstep delivery across central Dhaka is launching shortly."
          />
        </div>
      </fieldset>

      <div className="flex justify-end pt-1">
        <Button type="button" variant="secondary" size="md" onClick={onContinue}>
          <span>Continue to Payment</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </CheckoutAccordionCard>
  );
}

type PaymentOption = {
  id: CheckoutPaymentMethod;
  name: string;
  description: string;
  badge: string;
  badgeVariant: "accent" | "neutral";
  icon: typeof Banknote;
  disabled: boolean;
};

const PAYMENT_OPTIONS: readonly PaymentOption[] = [
  {
    id: "COD",
    name: "Cash on Delivery (COD)",
    description:
      "Pay in cash when your parcel arrives at your doorstep. Available nationwide across Bangladesh.",
    badge: "Recommended",
    badgeVariant: "accent",
    icon: Banknote,
    disabled: false
  },
  {
    id: "BKASH",
    name: "bKash",
    description:
      "Instant mobile wallet checkout via bKash (merchant onboarding in progress).",
    badge: "Coming Soon",
    badgeVariant: "neutral",
    icon: Wallet,
    disabled: true
  },
  {
    id: "NAGAD",
    name: "Nagad",
    description:
      "Direct digital settlement through your Nagad account (merchant onboarding in progress).",
    badge: "Coming Soon",
    badgeVariant: "neutral",
    icon: Wallet,
    disabled: true
  },
  {
    id: "SSLCOMMERZ",
    name: "SSLCommerz",
    description:
      "Visa, Mastercard, Amex & Bangladesh internet banking (merchant onboarding in progress).",
    badge: "Coming Soon",
    badgeVariant: "neutral",
    icon: ShieldCheck,
    disabled: true
  }
];

export type CheckoutPaymentStepProps = {
  isOpen: boolean;
  paymentMethod: CheckoutPaymentMethod;
  onToggle: () => void;
  onSelectPayment: (method: CheckoutPaymentMethod) => void;
};

export function CheckoutPaymentStep({
  isOpen,
  paymentMethod,
  onToggle,
  onSelectPayment
}: CheckoutPaymentStepProps) {
  const activeOption =
    PAYMENT_OPTIONS.find((opt) => opt.id === paymentMethod) ?? PAYMENT_OPTIONS[0];

  return (
    <CheckoutAccordionCard
      stepNumber={4}
      title="Payment Method"
      summary={activeOption.name}
      isOpen={isOpen}
      isComplete={!isOpen}
      actionLabel="Change"
      testId="checkout-step-payment"
      onToggle={onToggle}
    >
      <fieldset className="space-y-3">
        <legend className="sr-only">Choose payment method</legend>

        {PAYMENT_OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = paymentMethod === option.id;

          return (
            <div
              key={option.id}
              className={cn(
                "rounded-[var(--radius-md)] border p-3 transition-colors",
                option.disabled
                  ? "border-border bg-muted/40 opacity-70"
                  : selected
                    ? "border-accent bg-background/60"
                    : "border-border bg-surface hover:border-border-strong"
              )}
            >
              <Radio
                name="paymentMethod"
                value={option.id}
                checked={selected}
                disabled={option.disabled}
                onChange={() => {
                  if (!option.disabled) onSelectPayment(option.id);
                }}
                className="p-1"
                label={
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <Icon
                      size={15}
                      aria-hidden="true"
                      className={selected ? "text-accent" : "text-muted-foreground"}
                    />
                    <span>{option.name}</span>
                    <Badge variant={option.badgeVariant}>{option.badge}</Badge>
                  </span>
                }
                description={option.description}
              />
            </div>
          );
        })}
      </fieldset>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Lock size={13} aria-hidden="true" className="shrink-0 text-foreground" />
        <span>
          256-bit TLS encrypted checkout. No card details are stored on Elaris servers.
        </span>
      </p>
    </CheckoutAccordionCard>
  );
}
