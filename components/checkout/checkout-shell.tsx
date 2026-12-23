"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import {
  CheckoutEmptyView,
  CheckoutHeader,
  CheckoutLoadingView,
  CheckoutRedirectingView
} from "@/components/checkout/checkout-accordion-card";
import { CheckoutAddressStep } from "@/components/checkout/checkout-address-step";
import { CheckoutContactStep } from "@/components/checkout/checkout-contact-step";
import { CheckoutDeliveryStep, CheckoutPaymentStep } from "@/components/checkout/checkout-payment-step";
import { CheckoutSummary } from "@/components/checkout/checkout-summary";
import { Button } from "@/components/ui/button";
import { storePolicies } from "@/config/store";
import {
  deriveCheckoutShippingFee,
  getAreasForDistrict,
  getDistrictsForDivision,
  normalizeBdPhone,
  type BdDivision
} from "@/lib/checkout/bd-locations";
import {
  clearCheckoutSessionInfo,
  computeCheckoutDiscount,
  createIdempotencyKey,
  loadCheckoutFormData,
  persistCheckoutSessionInfo,
  validateCheckoutAddress,
  validateCheckoutContact,
  type CheckoutFieldErrors,
  type CheckoutFormData,
  type CheckoutStepId,
  type ValidatedCheckoutCoupon
} from "@/lib/checkout/checkout-session";
import { submitCheckoutOrder } from "@/lib/checkout/submit-order";
import { formatMoney } from "@/lib/utils/money";

const emptySubscribe = () => () => {};

export function CheckoutShell() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { items } = useCart();
  const [orderSubmitted, setOrderSubmitted] = useState(false);

  if (!mounted) return <CheckoutLoadingView />;
  if (items.length === 0 && !orderSubmitted) return <CheckoutEmptyView />;
  return (
    <CheckoutShellContent
      orderSubmitted={orderSubmitted}
      onOrderSubmitted={() => setOrderSubmitted(true)}
    />
  );
}

function CheckoutShellContent({
  orderSubmitted,
  onOrderSubmitted
}: {
  orderSubmitted: boolean;
  onOrderSubmitted: () => void;
}) {
  const router = useRouter();
  const { items, summary, clearCart } = useCart();
  const [formData, setFormData] = useState<CheckoutFormData>(loadCheckoutFormData);
  const [openStep, setOpenStep] = useState<CheckoutStepId | null>("contact");
  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({});
  const [appliedCoupon, setAppliedCoupon] = useState<ValidatedCheckoutCoupon | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const getIdempotencyKey = () => {
    if (!idempotencyKeyRef.current) idempotencyKeyRef.current = createIdempotencyKey();
    return idempotencyKeyRef.current;
  };

  const subtotalMinor = summary.subtotal;
  const shippingFeeMinor = deriveCheckoutShippingFee(subtotalMinor, formData.district);
  const { discountMinor, ineligibleReason } = useMemo(
    () => computeCheckoutDiscount(subtotalMinor, shippingFeeMinor, appliedCoupon),
    [appliedCoupon, shippingFeeMinor, subtotalMinor]
  );
  const grandTotalMinor = Math.max(0, subtotalMinor + shippingFeeMinor - discountMinor);
  const contactComplete = Object.keys(validateCheckoutContact(formData)).length === 0;
  const addressComplete = Object.keys(validateCheckoutAddress(formData)).length === 0;

  const toggleStep = (step: CheckoutStepId) => setOpenStep((curr) => (curr === step ? null : step));
  const updateField = <K extends keyof CheckoutFormData>(field: K, value: CheckoutFormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field in fieldErrors) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleDivisionChange = (division: BdDivision) => {
    setFormData((prev) => ({ ...prev, division, district: getDistrictsForDivision(division)[0] ?? "", area: "" }));
    setFieldErrors((prev) => ({ ...prev, division: undefined, district: undefined }));
  };

  const handleDistrictChange = (district: string) => {
    const validAreas = getAreasForDistrict(district);
    setFormData((prev) => ({ ...prev, district, area: validAreas.includes(prev.area) ? prev.area : "" }));
    setFieldErrors((prev) => ({ ...prev, district: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || loading) return;

    const contactErrs = validateCheckoutContact(formData);
    if (Object.keys(contactErrs).length > 0) {
      setFieldErrors(contactErrs);
      setOpenStep("contact");
      setError("Please complete your contact details before placing your order.");
      return;
    }
    const addressErrs = validateCheckoutAddress(formData);
    if (Object.keys(addressErrs).length > 0) {
      setFieldErrors(addressErrs);
      setOpenStep("address");
      setError("Please complete your shipping address before placing your order.");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError(null);
    persistCheckoutSessionInfo(formData);

    try {
      const outcome = await submitCheckoutOrder({
        formData, items, appliedCoupon, subtotalMinor, discountMinor,
        shippingFeeMinor, grandTotalMinor, idempotencyKey: getIdempotencyKey()
      });
      if (!outcome.ok) {
        if (outcome.status >= 400 && outcome.status < 500) idempotencyKeyRef.current = createIdempotencyKey();
        setError(outcome.error);
        submittingRef.current = false;
        setLoading(false);
        return;
      }
      onOrderSubmitted();
      if (outcome.paymentUrl) {
        window.location.assign(outcome.paymentUrl);
        return;
      }
      clearCheckoutSessionInfo();
      await clearCart();
      router.push(`/checkout/success?orderId=${encodeURIComponent(outcome.orderNumber)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while placing order.");
      submittingRef.current = false;
      setLoading(false);
    }
  };

  if (orderSubmitted) {
    return <CheckoutRedirectingView />;
  }

  return (
    <div className="space-y-8">
      <CheckoutHeader totalMinor={grandTotalMinor} />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} noValidate className="min-w-0 space-y-4">
          {error && (
            <div role="alert" className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-danger/40 bg-surface p-4 text-sm text-danger">
              <AlertCircle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <CheckoutContactStep
            isOpen={openStep === "contact"}
            isComplete={contactComplete}
            formData={formData}
            errors={fieldErrors}
            onToggle={() => toggleStep("contact")}
            onChange={updateField}
            onPhoneBlur={() => {
              if (!formData.phone.trim()) return;
              setFieldErrors((prev) => ({
                ...prev,
                phone: normalizeBdPhone(formData.phone) ? undefined : "Enter a valid Bangladesh mobile number (013–019, 11 digits)."
              }));
            }}
            onContinue={() => {
              const errs = validateCheckoutContact(formData);
              if (Object.keys(errs).length > 0) setFieldErrors((prev) => ({ ...prev, ...errs }));
              else setOpenStep("address");
            }}
          />

          <CheckoutAddressStep
            isOpen={openStep === "address"}
            isComplete={addressComplete}
            formData={formData}
            errors={fieldErrors}
            onToggle={() => toggleStep("address")}
            onChange={updateField}
            onDivisionChange={handleDivisionChange}
            onDistrictChange={handleDistrictChange}
            onContinue={() => {
              const errs = validateCheckoutAddress(formData);
              if (Object.keys(errs).length > 0) setFieldErrors((prev) => ({ ...prev, ...errs }));
              else setOpenStep("delivery");
            }}
          />

          <CheckoutDeliveryStep
            isOpen={openStep === "delivery"}
            isComplete={addressComplete}
            district={formData.district}
            shippingFeeMinor={shippingFeeMinor}
            deliverySpeed={formData.deliverySpeed}
            onToggle={() => toggleStep("delivery")}
            onSelectSpeed={(speed) => updateField("deliverySpeed", speed)}
            onContinue={() => setOpenStep("payment")}
          />

          <CheckoutPaymentStep
            isOpen={openStep === "payment"}
            paymentMethod={formData.paymentMethod}
            onToggle={() => toggleStep("payment")}
            onSelectPayment={(method) => updateField("paymentMethod", method)}
          />

          <div className="space-y-3 pt-2">
            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full" data-testid="place-order-button">
              {loading ? <span>Processing Order…</span> : <><span>Place Order</span><span className="tabular opacity-90">· {formatMoney(grandTotalMinor)}</span><ArrowRight size={16} aria-hidden="true" /></>}
            </Button>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
              <Link href="/cart" className="inline-flex min-h-[44px] items-center underline underline-offset-4 transition-colors hover:text-foreground">
                ← Return to shopping bag
              </Link>
              <span>{storePolicies.returns.days}-day complimentary exchange guarantee</span>
            </div>
          </div>
        </form>

        <CheckoutSummary
          items={items}
          district={formData.district}
          subtotalMinor={subtotalMinor}
          shippingFeeMinor={shippingFeeMinor}
          discountMinor={discountMinor}
          grandTotalMinor={grandTotalMinor}
          appliedCoupon={appliedCoupon}
          couponIneligibleReason={ineligibleReason}
          onCouponApplied={setAppliedCoupon}
          onCouponRemoved={() => setAppliedCoupon(null)}
        />
      </div>
    </div>
  );
}
