"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { CheckoutAccordionCard } from "@/components/checkout/checkout-accordion-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeBdPhone } from "@/lib/checkout/bd-locations";
import type {
  CheckoutFieldErrors,
  CheckoutFormData
} from "@/lib/checkout/checkout-session";

export type CheckoutContactStepProps = {
  isOpen: boolean;
  isComplete: boolean;
  formData: CheckoutFormData;
  errors: CheckoutFieldErrors;
  onToggle: () => void;
  onChange: <K extends keyof CheckoutFormData>(
    field: K,
    value: CheckoutFormData[K]
  ) => void;
  onPhoneBlur: () => void;
  onContinue: () => void;
};

export function CheckoutContactStep({
  isOpen,
  isComplete,
  formData,
  errors,
  onToggle,
  onChange,
  onPhoneBlur,
  onContinue
}: CheckoutContactStepProps) {
  const normalizedPhone = normalizeBdPhone(formData.phone);
  const summaryParts = [
    formData.fullName.trim(),
    formData.email.trim(),
    normalizedPhone ?? formData.phone.trim()
  ].filter(Boolean);

  return (
    <CheckoutAccordionCard
      stepNumber={1}
      title="Contact Details"
      summary={
        summaryParts.length > 0
          ? summaryParts.join(" · ")
          : "Guest checkout — name, email & Bangladesh mobile"
      }
      isOpen={isOpen}
      isComplete={isComplete}
      testId="checkout-step-contact"
      onToggle={onToggle}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>Checking out as a guest — no account required.</span>
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center font-medium text-foreground underline underline-offset-4 transition-colors hover:text-accent"
        >
          Returning client? Sign in
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          id="fullName"
          name="fullName"
          label="Full name"
          type="text"
          autoComplete="name"
          required
          value={formData.fullName}
          onChange={(e) => onChange("fullName", e.target.value)}
          placeholder="e.g. Rahim Uddin"
          error={errors.fullName}
        />

        <Input
          id="email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
          value={formData.email}
          onChange={(e) => onChange("email", e.target.value)}
          placeholder="name@example.com"
          error={errors.email}
        />

        <div className="space-y-1.5 sm:col-span-2">
          <Input
            id="phone"
            name="phone"
            label="Bangladesh mobile number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={formData.phone}
            onChange={(e) => onChange("phone", e.target.value)}
            onBlur={onPhoneBlur}
            placeholder="01712 345 678 or +880 1712 345 678"
            hint={
              normalizedPhone
                ? undefined
                : "Used by our courier for delivery confirmation (013–019)."
            }
            error={errors.phone}
          />
          {normalizedPhone && !errors.phone && (
            <p
              data-testid="phone-normalized-preview"
              className="tabular inline-flex items-center gap-1.5 text-xs font-medium text-success"
            >
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Courier contact verified: {normalizedPhone}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <Button type="button" variant="secondary" size="md" onClick={onContinue}>
          <span>Continue to Address</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </CheckoutAccordionCard>
  );
}
