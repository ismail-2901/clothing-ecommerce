"use client";

import { Check, Copy, Pencil, Trash2 } from "lucide-react";
import type { CouponItem } from "@/components/admin/admin-offers-manager";
import { IconButton } from "@/components/ui/icon-button";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

function formatBenefit(coupon: CouponItem): string {
  if (coupon.type === "FREE_SHIPPING") return "Free Shipping";
  if (coupon.type === "PERCENTAGE") return `${coupon.value}% off`;
  return `${formatMoney(coupon.value)} off`;
}

function CouponStatusBadge({ status }: { status: CouponItem["status"] }) {
  const tone =
    status === "ACTIVE"
      ? "border-success/25 bg-success/12 text-success"
      : status === "INACTIVE"
        ? "border-warning/25 bg-warning/12 text-warning"
        : "border-border bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", tone)}>
      {status}
    </span>
  );
}

export function OffersDesktopTable({
  coupons,
  copiedCode,
  togglingId,
  onCopy,
  onToggle,
  onEdit,
  onDelete
}: {
  coupons: CouponItem[];
  copiedCode: string | null;
  togglingId: string | null;
  onCopy: (code: string) => void;
  onToggle: (coupon: CouponItem) => void;
  onEdit: (coupon: CouponItem) => void;
  onDelete: (coupon: CouponItem) => void;
}) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        <tr>
          <th className="px-4 py-3">Code</th>
          <th className="px-4 py-3">Offer</th>
          <th className="px-4 py-3">Benefit</th>
          <th className="px-4 py-3">Redemptions</th>
          <th className="px-4 py-3">Status</th>
          <th className="px-4 py-3 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {coupons.map((coupon) => (
          <tr key={coupon.id} className="transition-colors hover:bg-muted/40">
            <td className="px-4 py-3">
              <div className="inline-flex items-center gap-1.5">
                <span className="tabular rounded-md border border-border bg-muted/60 px-2.5 py-1 font-mono text-xs font-semibold text-foreground">
                  {coupon.code}
                </span>
                <IconButton
                  label={`Copy code ${coupon.code}`}
                  variant="ghost"
                  onClick={() => onCopy(coupon.code)}
                >
                  {copiedCode === coupon.code ? (
                    <Check size={14} aria-hidden="true" className="text-success" />
                  ) : (
                    <Copy size={14} aria-hidden="true" />
                  )}
                </IconButton>
              </div>
            </td>
            <td className="px-4 py-3">
              <p className="font-medium text-foreground">{coupon.title}</p>
              <p className="tabular text-xs text-muted-foreground">
                {coupon.minSubtotal ? `Min ${formatMoney(coupon.minSubtotal)}` : "No minimum"}
                {coupon.endsAt
                  ? ` · Ends ${new Date(coupon.endsAt).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })}`
                  : ""}
              </p>
            </td>
            <td className="tabular px-4 py-3 font-medium text-accent whitespace-nowrap">
              {formatBenefit(coupon)}
            </td>
            <td className="tabular px-4 py-3 text-xs text-foreground">
              {coupon.usageCount}
              {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}
            </td>
            <td className="px-4 py-3">
              <button
                type="button"
                disabled={togglingId === coupon.id}
                onClick={() => onToggle(coupon)}
                className="min-h-[44px] inline-flex items-center cursor-pointer disabled:opacity-50"
              >
                <CouponStatusBadge status={coupon.status} />
              </button>
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center justify-end gap-1">
                <IconButton label={`Edit ${coupon.code}`} variant="ghost" onClick={() => onEdit(coupon)}>
                  <Pencil size={15} aria-hidden="true" />
                </IconButton>
                <IconButton
                  label={`Delete ${coupon.code}`}
                  variant="ghost"
                  onClick={() => onDelete(coupon)}
                  className="text-danger hover:bg-danger/10"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </IconButton>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function OffersMobileCards({
  coupons,
  onCopy,
  onToggle,
  onEdit,
  onDelete
}: {
  coupons: CouponItem[];
  onCopy: (code: string) => void;
  onToggle: (coupon: CouponItem) => void;
  onEdit: (coupon: CouponItem) => void;
  onDelete: (coupon: CouponItem) => void;
}) {
  return (
    <>
      {coupons.map((coupon) => (
        <article key={coupon.id} className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="tabular font-mono text-sm font-semibold text-foreground">
                {coupon.code}
              </p>
              <p className="truncate text-sm text-muted-foreground">{coupon.title}</p>
            </div>
            <p className="tabular shrink-0 text-xs font-semibold text-accent">
              {formatBenefit(coupon)}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => onToggle(coupon)} className="min-h-[44px] inline-flex items-center cursor-pointer">
              <CouponStatusBadge status={coupon.status} />
            </button>
            <div className="flex items-center gap-1">
              <IconButton label={`Copy code ${coupon.code}`} variant="ghost" onClick={() => onCopy(coupon.code)}>
                <Copy size={15} aria-hidden="true" />
              </IconButton>
              <IconButton label={`Edit ${coupon.code}`} variant="ghost" onClick={() => onEdit(coupon)}>
                <Pencil size={15} aria-hidden="true" />
              </IconButton>
              <IconButton
                label={`Delete ${coupon.code}`}
                variant="ghost"
                onClick={() => onDelete(coupon)}
                className="text-danger hover:bg-danger/10"
              >
                <Trash2 size={15} aria-hidden="true" />
              </IconButton>
            </div>
          </div>
        </article>
      ))}
    </>
  );
}
