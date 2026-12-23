"use client";

import { useMemo } from "react";
import {
  Feather,
  Gem,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Shirt,
  Sparkles,
  Truck
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Rating } from "@/components/ui/rating";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { storePolicies } from "@/config/store";
import type { CatalogProduct, ProductReviewSummary } from "@/features/catalog/data";
import { formatMoney } from "@/lib/utils/money";

export type PdpDetailsTabId = "details" | "delivery" | "reviews";

export type PdpDetailsTabsProps = {
  product: CatalogProduct;
  reviewSummary?: ProductReviewSummary;
  requestedTab?: { id: PdpDetailsTabId; seq: number };
  onOpenSizeGuide: () => void;
};

const ATELIER_PILLARS = [
  { icon: Feather, label: "Breathable natural textiles" },
  { icon: Gem, label: "Artisanal finish & seams" },
  { icon: Shirt, label: "Seasonless capsule cut" },
  { icon: Sparkles, label: "Enduring architectural drape" }
];

export function PdpDetailsTabs({
  product,
  reviewSummary,
  requestedTab,
  onOpenSizeGuide
}: PdpDetailsTabsProps) {
  const reviewCount = reviewSummary?.totalCount ?? 0;

  const tabs = useMemo<TabItem[]>(
    () => [
      {
        id: "details",
        label: "Details",
        content: (
          <div className="space-y-6 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
            <div className="max-w-3xl space-y-4">
              <p className="text-sm leading-relaxed text-foreground">
                {product.description ||
                  `Tailored with understated architectural precision, this ${product.name.toLowerCase()} balances clean drape with lasting comfort across seasons.`}
              </p>

              <dl className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Material &amp; Composition
                  </dt>
                  <dd className="text-sm text-foreground">
                    {product.material ||
                      "Combed long-staple natural fibers selected for breathability and shape retention."}
                  </dd>
                </div>

                <div className="space-y-1">
                  <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Garment Care
                  </dt>
                  <dd className="text-sm text-foreground">
                    {product.care ||
                      "Machine wash cold on delicate cycle with similar tones. Hang dry in shade; warm iron if needed."}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-muted-foreground">
                Need exact garment dimensions?{" "}
                <button
                  type="button"
                  onClick={onOpenSizeGuide}
                  className="inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-accent"
                >
                  Open Size &amp; Fit Guide
                </button>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border pt-5 lg:grid-cols-4">
              {ATELIER_PILLARS.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-border bg-background p-4 text-center"
                >
                  <Icon size={18} aria-hidden="true" className="text-foreground" />
                  <p className="text-xs font-medium text-foreground">{label}</p>
                </div>
              ))}
            </div>
          </div>
        )
      },
      {
        id: "delivery",
        label: "Delivery & Returns",
        content: (
          <div className="grid grid-cols-1 gap-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6 md:grid-cols-2">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Truck size={18} aria-hidden="true" className="text-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Dispatch &amp; Delivery</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Orders confirmed before{" "}
                <strong className="font-medium text-foreground">
                  {storePolicies.shipping.dispatchCutoff}
                </strong>{" "}
                dispatch the same day from our Dhaka atelier.
              </p>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>
                  Inside Dhaka:{" "}
                  <span className="tabular font-medium text-foreground">
                    {storePolicies.shipping.dhakaDays} (
                    {formatMoney(storePolicies.shipping.insideDhakaFee * 100)})
                  </span>
                </li>
                <li>
                  Nationwide:{" "}
                  <span className="tabular font-medium text-foreground">
                    {storePolicies.shipping.outsideDhakaDays} (
                    {formatMoney(storePolicies.shipping.outsideDhakaFee * 100)})
                  </span>
                </li>
                <li>
                  Complimentary shipping:{" "}
                  <span className="font-medium text-foreground">
                    {storePolicies.shipping.freeDeliveryText}
                  </span>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 border-t border-border pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-5">
              <div className="flex items-center gap-2">
                <RotateCcw size={18} aria-hidden="true" className="text-foreground" />
                <h3 className="text-sm font-semibold text-foreground">Returns &amp; Exchanges</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                We offer a{" "}
                <strong className="font-medium text-foreground">
                  {storePolicies.returns.description}
                </strong>{" "}
                on unworn garments with original tags intact.
              </p>
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                <li>
                  Refund processing:{" "}
                  <span className="tabular font-medium text-foreground">
                    {storePolicies.returns.refundDays}
                  </span>
                </li>
                <li>
                  Damaged or defective item window:{" "}
                  <span className="tabular font-medium text-foreground">
                    Within {storePolicies.returns.defectiveHours} hours of delivery
                  </span>
                </li>
              </ul>
            </div>
          </div>
        )
      },
      {
        id: "reviews",
        label: reviewCount > 0 ? `Reviews (${reviewCount})` : "Reviews",
        content: (
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
            {reviewSummary && reviewSummary.totalCount > 0 ? (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-border bg-background p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <span className="tabular text-3xl font-semibold text-foreground">
                      {reviewSummary.averageRating.toFixed(1)}
                    </span>
                    <div className="space-y-1">
                      <Rating value={reviewSummary.averageRating} />
                      <p className="tabular text-xs text-muted-foreground">
                        Based on {reviewSummary.totalCount}{" "}
                        {reviewSummary.totalCount === 1 ? "review" : "reviews"}
                      </p>
                    </div>
                  </div>
                  {reviewSummary.verifiedCount > 0 && (
                    <Badge variant="success" className="w-fit tabular">
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>
                        {reviewSummary.verifiedCount} verified{" "}
                        {reviewSummary.verifiedCount === 1 ? "purchase" : "purchases"}
                      </span>
                    </Badge>
                  )}
                </div>

                <div className="divide-y divide-border">
                  {reviewSummary.reviews.map((rev) => (
                    <article key={rev.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {rev.authorName}
                          </span>
                          {rev.isVerifiedPurchase && (
                            <Badge variant="success">
                              <ShieldCheck size={12} aria-hidden="true" />
                              <span>Verified buyer</span>
                            </Badge>
                          )}
                        </div>
                        <time
                          dateTime={rev.createdAt}
                          className="tabular text-xs text-muted-foreground"
                        >
                          {new Date(rev.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            timeZone: "Asia/Dhaka"
                          })}
                        </time>
                      </div>

                      <Rating value={rev.rating} />

                      {rev.title && (
                        <h3 className="text-sm font-semibold text-foreground">{rev.title}</h3>
                      )}
                      {rev.body && (
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {rev.body}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState
                icon={MessageSquare}
                title="No reviews yet"
                description="Verified clients can share fit, drape, and fabric notes here once their order arrives."
                className="border-0 bg-transparent py-8"
              />
            )}
          </div>
        )
      }
    ],
    [onOpenSizeGuide, product.care, product.description, product.material, product.name, reviewCount, reviewSummary]
  );

  return (
    <section
      id="pdp-details-tabs"
      aria-label="Product details"
      className="scroll-mt-24 border-t border-border pt-10"
    >
      <Tabs
        key={requestedTab ? `${requestedTab.id}-${requestedTab.seq}` : "default"}
        defaultId={requestedTab?.id ?? "details"}
        tabs={tabs}
      />
    </section>
  );
}
