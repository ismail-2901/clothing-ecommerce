import { Tag, Truck } from "lucide-react";
import { CopyCouponButton } from "@/components/offers/copy-coupon-button";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/utils/money";

export type PublicCoupon = {
  id: string;
  code: string;
  title: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  value: number;
  minSubtotal: number | null;
  maxDiscount: number | null;
  endsAt: Date | null;
};

export function formatCouponBenefit(coupon: PublicCoupon): string {
  if (coupon.type === "PERCENTAGE") {
    return `${coupon.value}% Off`;
  }
  if (coupon.type === "FIXED_AMOUNT") {
    return `${formatMoney(coupon.value)} Off`;
  }
  return "Free Delivery";
}

function formatCouponSummary(coupon: PublicCoupon): string {
  const parts: string[] = [];
  if (coupon.type === "PERCENTAGE" && coupon.maxDiscount) {
    parts.push(`Capped at ${formatMoney(coupon.maxDiscount)} discount`);
  }
  if (coupon.minSubtotal && coupon.minSubtotal > 0) {
    parts.push(`Minimum order ${formatMoney(coupon.minSubtotal)}`);
  } else {
    parts.push("Valid across eligible catalog items");
  }
  return parts.join(" · ");
}

function formatValidThrough(date: Date | null): string | null {
  if (!date) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

export function CouponCard({ coupon }: { coupon: PublicCoupon }) {
  const validThrough = formatValidThrough(coupon.endsAt);
  const isShipping = coupon.type === "FREE_SHIPPING";

  return (
    <article className="flex flex-col justify-between gap-5 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-[var(--shadow-sm)]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={isShipping ? "success" : "accent"}>
            {isShipping ? (
              <Truck size={12} aria-hidden="true" />
            ) : (
              <Tag size={12} aria-hidden="true" />
            )}
            <span className="tabular">{formatCouponBenefit(coupon)}</span>
          </Badge>
          {validThrough && (
            <span className="tabular text-xs text-muted-foreground">
              Valid through {validThrough}
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground">{coupon.title}</h3>
          <p className="tabular text-sm leading-relaxed text-muted-foreground">
            {formatCouponSummary(coupon)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <code className="rounded-[var(--radius-sm)] border border-border bg-muted px-3.5 py-2 font-mono text-sm font-semibold tracking-wider text-foreground">
          {coupon.code}
        </code>
        <CopyCouponButton code={coupon.code} />
      </div>
    </article>
  );
}
