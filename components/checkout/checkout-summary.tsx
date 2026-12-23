"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Banknote, CheckCircle2, RotateCcw, ShieldCheck, Tag, Truck, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { storePolicies } from "@/config/store";
import type { CartItem } from "@/features/cart/cart";
import type { CouponRule } from "@/features/pricing/pricing";
import { isInsideDhaka } from "@/lib/checkout/bd-locations";
import type { ValidatedCheckoutCoupon } from "@/lib/checkout/checkout-session";
import { formatMoney } from "@/lib/utils/money";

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

export type CheckoutSummaryProps = {
  items: CartItem[];
  district: string;
  subtotalMinor: number;
  shippingFeeMinor: number;
  discountMinor: number;
  grandTotalMinor: number;
  appliedCoupon: ValidatedCheckoutCoupon | null;
  couponIneligibleReason: string | null;
  onCouponApplied: (coupon: ValidatedCheckoutCoupon) => void;
  onCouponRemoved: () => void;
};

export function CheckoutSummary({
  items,
  district,
  subtotalMinor,
  shippingFeeMinor,
  discountMinor,
  grandTotalMinor,
  appliedCoupon,
  couponIneligibleReason,
  onCouponApplied,
  onCouponRemoved
}: CheckoutSummaryProps) {
  const { toast } = useToast();
  const promoId = useId();
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const submittingRef = useRef(false);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const zoneLabel = isInsideDhaka(district) ? "Inside Dhaka" : "Outside Dhaka";

  const handleApplyCoupon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanCode = couponInput.trim().toUpperCase();
    if (!cleanCode || couponLoading || submittingRef.current) return;

    submittingRef.current = true;
    setCouponError(null);
    setCouponLoading(true);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          cartSubtotal: subtotalMinor,
          shippingFee: shippingFeeMinor
        })
      });
      const data = (await response.json().catch(() => null)) as ValidateCouponResponse | null;

      if (!response.ok || !data?.valid || !data?.code) {
        setCouponError(data?.error ?? "Invalid coupon code.");
        onCouponRemoved();
        return;
      }

      onCouponApplied({
        code: data.code,
        title: data.title ?? "Promotional discount",
        kind: data.kind ?? "FIXED_AMOUNT",
        value: data.value ?? 0,
        minSubtotal: data.minSubtotal ?? null,
        maxDiscount: data.maxDiscount ?? null,
        discountAmount: data.discountAmount ?? 0,
        validatedSubtotal: subtotalMinor,
        validatedShippingFee: shippingFeeMinor
      });
      setCouponInput("");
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

  return (
    <aside
      aria-labelledby="checkout-summary-heading"
      data-testid="checkout-summary"
      className="glass min-w-0 space-y-6 rounded-[var(--radius-lg)] p-5 sm:p-7 lg:sticky lg:top-24"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <h2
            id="checkout-summary-heading"
            className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground"
          >
            Order Summary
          </h2>
          <Badge variant="neutral" className="tabular shrink-0">{itemCount}</Badge>
        </div>
        <Link
          href="/cart"
          className="inline-flex min-h-[44px] items-center text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          Edit bag
        </Link>
      </div>

      <ul className="max-h-72 divide-y divide-border overflow-y-auto pr-1">
        {items.map((item) => {
          const unitPrice = item.unitPrice ?? item.price;
          return (
            <li key={item.id || item.sku} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-border bg-muted">
                  {item.image ? (
                    <Image src={item.image} alt={item.name} fill className="object-cover object-top" sizes="48px" />
                  ) : null}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                  <p className="tabular truncate text-xs text-muted-foreground">
                    {[item.color || "Standard", item.size || "One Size", `Qty ${item.quantity}`].join(" · ")}
                  </p>
                </div>
              </div>
              <span className="tabular shrink-0 text-sm font-semibold text-foreground">
                {formatMoney(unitPrice * item.quantity)}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="space-y-2.5 border-t border-border pt-4 text-sm">
        <div className="flex items-center justify-between gap-4 text-muted-foreground">
          <span>Subtotal</span>
          <span className="tabular font-medium text-foreground">{formatMoney(subtotalMinor)}</span>
        </div>
        {appliedCoupon && discountMinor > 0 && (
          <div data-testid="checkout-discount-row" className="flex items-center justify-between gap-4 font-medium text-success">
            <span>Coupon ({appliedCoupon.code})</span>
            <span className="tabular">-{formatMoney(discountMinor)}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 text-muted-foreground">
          <span>Delivery ({zoneLabel})</span>
          {shippingFeeMinor === 0 ? (
            <span className="font-medium text-success">Complimentary</span>
          ) : (
            <span className="tabular font-medium text-foreground">{formatMoney(shippingFeeMinor)}</span>
          )}
        </div>
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Total</span>
          <span data-testid="checkout-grand-total" className="tabular text-xl font-semibold text-foreground">
            {formatMoney(grandTotalMinor)}
          </span>
        </div>
        {appliedCoupon && discountMinor > 0 && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-success">
            <CheckCircle2 size={14} aria-hidden="true" className="shrink-0" />
            <span>You save <span className="tabular">{formatMoney(discountMinor)}</span> with {appliedCoupon.code}</span>
          </p>
        )}
        {appliedCoupon && couponIneligibleReason && (
          <p role="status" className="text-xs font-medium text-warning">{couponIneligibleReason}</p>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-border bg-surface p-3.5 text-xs">
        <Banknote size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
        <div className="space-y-0.5">
          <p className="font-semibold text-foreground">Pay on delivery</p>
          <p className="leading-relaxed text-muted-foreground">
            No advance payment required. Hand{" "}
            <strong className="tabular font-semibold text-foreground">{formatMoney(grandTotalMinor)}</strong> to the courier upon receiving your parcel.
          </p>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        {appliedCoupon ? (
          <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface py-1.5 pl-3.5 pr-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <Tag size={14} aria-hidden="true" className="shrink-0 text-accent" />
              <span className="truncate text-xs font-semibold text-foreground">{appliedCoupon.code}</span>
              <span className="truncate text-xs text-muted-foreground">— {appliedCoupon.title}</span>
            </div>
            <IconButton
              label={`Remove coupon ${appliedCoupon.code}`}
              variant="ghost"
              size="sm"
              onClick={() => {
                setCouponError(null);
                onCouponRemoved();
              }}
              className="text-muted-foreground hover:text-danger"
            >
              <X size={16} aria-hidden="true" />
            </IconButton>
          </div>
        ) : (
          <form onSubmit={handleApplyCoupon} className="space-y-2" noValidate>
            <label htmlFor={promoId} className="block text-sm font-medium text-foreground">Promo code</label>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  id={promoId}
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value);
                    if (couponError) setCouponError(null);
                  }}
                  placeholder="Enter code"
                  autoComplete="off"
                  disabled={couponLoading}
                  error={couponError ?? undefined}
                />
              </div>
              <Button type="submit" variant="secondary" size="md" loading={couponLoading} disabled={couponLoading || !couponInput.trim()} className="h-12 shrink-0 px-5">
                Apply
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-border pt-4 text-center text-xs text-muted-foreground">
        <div className="space-y-1">
          <Truck size={16} aria-hidden="true" className="mx-auto text-foreground" />
          <p className="font-medium text-foreground">Nationwide</p>
          <p className="text-[11px]">{storePolicies.shipping.freeDeliveryShort}</p>
        </div>
        <div className="space-y-1">
          <RotateCcw size={16} aria-hidden="true" className="mx-auto text-foreground" />
          <p className="font-medium text-foreground">{storePolicies.returns.days}-Day Return</p>
          <p className="text-[11px]">Easy exchange</p>
        </div>
        <div className="space-y-1">
          <ShieldCheck size={16} aria-hidden="true" className="mx-auto text-foreground" />
          <p className="font-medium text-foreground">Encrypted</p>
          <p className="text-[11px]">256-bit SSL</p>
        </div>
      </div>
    </aside>
  );
}
