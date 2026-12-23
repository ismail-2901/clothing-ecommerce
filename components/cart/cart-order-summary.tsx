"use client";

import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Tag, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { storePolicies } from "@/config/store";
import { calculateCartTotals, type CouponRule } from "@/features/pricing/pricing";
import { formatMoney } from "@/lib/utils/money";

type AppliedCoupon = {
  code: string;
  title: string;
  kind: CouponRule["kind"];
  value: number;
  minSubtotal: number | null;
  maxDiscount: number | null;
  discountAmount: number;
  validatedSubtotal: number;
  validatedShippingFee: number;
};

type ValidateCouponResponse = {
  valid?: boolean;
  error?: string;
  code?: string;
  title?: string;
  kind?: CouponRule["kind"];
  value?: number;
  minSubtotal?: number | null;
  maxDiscount?: number | null;
  discountAmount?: number;
};

export type CartOrderSummaryProps = {
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
};

export function CartOrderSummary({
  itemCount,
  subtotal,
  shippingFee,
  grandTotal
}: CartOrderSummaryProps) {
  const { toast } = useToast();
  const promoInputId = useId();

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const submittingRef = useRef(false);

  const totals = useMemo(() => {
    if (!appliedCoupon) {
      return { discountAmount: 0, effectiveGrandTotal: grandTotal, ineligibleReason: null as string | null };
    }

    if (
      subtotal === appliedCoupon.validatedSubtotal &&
      shippingFee === appliedCoupon.validatedShippingFee
    ) {
      const discountAmount = appliedCoupon.discountAmount;
      return {
        discountAmount,
        effectiveGrandTotal: Math.max(0, subtotal + shippingFee - discountAmount),
        ineligibleReason: null as string | null
      };
    }

    if (appliedCoupon.minSubtotal !== null && subtotal < appliedCoupon.minSubtotal) {
      return {
        discountAmount: 0,
        effectiveGrandTotal: grandTotal,
        ineligibleReason: `Minimum order ${formatMoney(appliedCoupon.minSubtotal)} required for ${appliedCoupon.code}.`
      };
    }

    try {
      const pricing = calculateCartTotals({
        lines: [{ id: "__cart__", productId: "__cart__", name: "Cart", unitPrice: subtotal, quantity: 1 }],
        coupon: {
          code: appliedCoupon.code,
          kind: appliedCoupon.kind,
          value: appliedCoupon.value,
          minSubtotal: appliedCoupon.minSubtotal ?? undefined,
          maxDiscount: appliedCoupon.maxDiscount ?? undefined
        },
        shippingFee
      });

      return {
        discountAmount: pricing.couponDiscount,
        effectiveGrandTotal: Math.max(0, subtotal + shippingFee - pricing.couponDiscount),
        ineligibleReason: null as string | null
      };
    } catch {
      return {
        discountAmount: 0,
        effectiveGrandTotal: grandTotal,
        ineligibleReason: `Coupon ${appliedCoupon.code} does not apply to the updated bag.`
      };
    }
  }, [appliedCoupon, grandTotal, shippingFee, subtotal]);

  const handleApplyCoupon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = couponCode.trim().toUpperCase();
    if (!code || couponLoading || submittingRef.current) return;

    submittingRef.current = true;
    setCouponError(null);
    setCouponLoading(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, cartSubtotal: subtotal, shippingFee })
      });
      const data = (await res.json()) as ValidateCouponResponse;

      if (!res.ok || !data.valid || !data.code) {
        setCouponError(data.error ?? "Invalid coupon code.");
        setAppliedCoupon(null);
        return;
      }

      setAppliedCoupon({
        code: data.code,
        title: data.title ?? "Promotional discount",
        kind: data.kind ?? "FIXED_AMOUNT",
        value: data.value ?? 0,
        minSubtotal: data.minSubtotal ?? null,
        maxDiscount: data.maxDiscount ?? null,
        discountAmount: data.discountAmount ?? 0,
        validatedSubtotal: subtotal,
        validatedShippingFee: shippingFee
      });
      setCouponCode("");
      toast({
        title: `Coupon ${data.code} applied`,
        description: data.title ?? "Discount updated in your order summary.",
        tone: "success"
      });
    } catch {
      setCouponError("Could not validate coupon. Please try again.");
    } finally {
      submittingRef.current = false;
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  return (
    <aside
      aria-labelledby="cart-summary-heading"
      className="glass min-w-0 space-y-6 rounded-[var(--radius-lg)] p-6 sm:p-7 lg:sticky lg:top-24"
    >
      <h2
        id="cart-summary-heading"
        className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground"
      >
        Order Summary
      </h2>

      <div className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4 text-muted-foreground">
          <span>
            Subtotal (<span className="tabular">{itemCount}</span>{" "}
            {itemCount === 1 ? "item" : "items"})
          </span>
          <span className="tabular font-medium text-foreground">{formatMoney(subtotal)}</span>
        </div>

        {appliedCoupon && totals.discountAmount > 0 && (
          <div
            data-testid="cart-discount-row"
            className="flex items-center justify-between gap-4 font-medium text-success"
          >
            <span>Coupon ({appliedCoupon.code})</span>
            <span className="tabular">-{formatMoney(totals.discountAmount)}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 text-muted-foreground">
          <span>Estimated delivery</span>
          {shippingFee === 0 ? (
            <span className="font-medium text-success">Complimentary</span>
          ) : (
            <span className="tabular font-medium text-foreground">{formatMoney(shippingFee)}</span>
          )}
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {storePolicies.shipping.freeDeliveryText}
        </p>
      </div>

      <div className="space-y-1.5 border-t border-border pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Estimated Total
          </span>
          <span
            data-testid="cart-grand-total"
            className="tabular text-xl font-semibold text-foreground"
          >
            {formatMoney(totals.effectiveGrandTotal)}
          </span>
        </div>

        {appliedCoupon && totals.discountAmount > 0 && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-success">
            <CheckCircle2 size={14} aria-hidden="true" className="shrink-0" />
            <span>
              You save <span className="tabular">{formatMoney(totals.discountAmount)}</span> with{" "}
              {appliedCoupon.code}
            </span>
          </p>
        )}

        {appliedCoupon && totals.ineligibleReason && (
          <p role="status" className="text-xs font-medium text-warning">
            {totals.ineligibleReason}
          </p>
        )}
      </div>

      <div className="border-t border-border pt-4">
        {appliedCoupon ? (
          <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-border bg-surface py-1.5 pl-3.5 pr-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <Tag size={14} aria-hidden="true" className="shrink-0 text-accent" />
              <span className="shrink-0 text-xs font-semibold text-foreground">
                {appliedCoupon.code}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                — {appliedCoupon.title}
              </span>
            </div>
            <IconButton
              label={`Remove coupon ${appliedCoupon.code}`}
              variant="ghost"
              size="sm"
              onClick={handleRemoveCoupon}
              className="text-muted-foreground hover:text-danger"
            >
              <X size={16} aria-hidden="true" />
            </IconButton>
          </div>
        ) : (
          <form onSubmit={handleApplyCoupon} className="space-y-2" noValidate>
            <label htmlFor={promoInputId} className="block text-sm font-medium text-foreground">
              Promo code
            </label>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  id={promoInputId}
                  type="text"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value);
                    if (couponError) setCouponError(null);
                  }}
                  placeholder="Enter code"
                  autoComplete="off"
                  disabled={couponLoading}
                  error={couponError ?? undefined}
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                size="md"
                loading={couponLoading}
                disabled={couponLoading || !couponCode.trim()}
                className="h-12 shrink-0 px-5"
              >
                Apply
              </Button>
            </div>
          </form>
        )}
      </div>

      <Button asChild variant="primary" size="lg" className="w-full">
        <Link href="/checkout">
          <span>Proceed to Checkout</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </Button>

      <div className="grid grid-cols-3 gap-2 border-t border-border pt-4 text-center text-xs text-muted-foreground">
        <div className="space-y-1">
          <Truck size={16} aria-hidden="true" className="mx-auto text-foreground" />
          <p className="font-medium text-foreground">Free Delivery</p>
          <p className="text-[11px]">{storePolicies.shipping.freeDeliveryShort}</p>
        </div>
        <div className="space-y-1">
          <RotateCcw size={16} aria-hidden="true" className="mx-auto text-foreground" />
          <p className="font-medium text-foreground">{storePolicies.returns.days}-Day Return</p>
          <p className="text-[11px]">Easy exchange</p>
        </div>
        <div className="space-y-1">
          <ShieldCheck size={16} aria-hidden="true" className="mx-auto text-foreground" />
          <p className="font-medium text-foreground">Secure</p>
          <p className="text-[11px]">COD &amp; Online</p>
        </div>
      </div>
    </aside>
  );
}
