import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Tag, Truck } from "lucide-react";
import { CopyCouponButton } from "@/components/offers/copy-coupon-button";
import { CouponCard, type PublicCoupon } from "@/components/offers/coupon-card";
import { ProductCard } from "@/components/product/product-card";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { storePolicies } from "@/config/store";
import { prisma } from "@/db/prisma";
import { getFilteredProducts } from "@/features/catalog/data";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Offers & Discounts – Elaris",
  description: "Browse active promo codes, seasonal privileges, and curated offers at Elaris.",
  alternates: {
    canonical: "/offers"
  }
};

const INTERNAL_KEYWORDS = ["STAFF", "INTERNAL", "SECRET", "TEST", "ADMIN"];

function isPublicCoupon(
  coupon: PublicCoupon & { usageLimit: number | null; usageCount: number }
): boolean {
  const codeUpper = coupon.code.toUpperCase();
  const titleUpper = coupon.title.toUpperCase();
  const isInternal = INTERNAL_KEYWORDS.some(
    (kw) => codeUpper.includes(kw) || titleUpper.includes(kw)
  );
  const isExhausted =
    coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit;
  return !isInternal && !isExhausted;
}

async function getLivePublicCoupons(): Promise<PublicCoupon[]> {
  try {
    const now = new Date();
    const rows = await prisma.coupon.findMany({
      where: {
        status: "ACTIVE",
        deletedAt: null,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }
        ]
      },
      select: {
        id: true,
        code: true,
        title: true,
        type: true,
        value: true,
        minSubtotal: true,
        maxDiscount: true,
        endsAt: true,
        usageLimit: true,
        usageCount: true
      },
      orderBy: { createdAt: "desc" },
      take: 12
    });
    return rows.filter(isPublicCoupon);
  } catch (err) {
    console.error("[offers:getLivePublicCoupons]", err);
    return [];
  }
}

export default async function OffersPage() {
  const [liveCoupons, { products }] = await Promise.all([
    getLivePublicCoupons(),
    getFilteredProducts({}, { page: 1, perPage: 24 })
  ]);

  const hasShipFreeInDb = liveCoupons.some(
    (c) => c.code.toUpperCase() === storePolicies.shipping.freeShippingCode
  );

  const discountedProducts = products.filter((product) =>
    product.variants.some(
      (variant) =>
        typeof variant.compareAtPrice === "number" &&
        variant.compareAtPrice > variant.price
    )
  );
  const showcaseProducts =
    discountedProducts.length > 0 ? discountedProducts : products.slice(0, 4);

  return (
    <div className="container-shell space-y-12 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Offers" }]}
          className="text-xs"
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Privileges &amp; Promotions
        </p>
        <h1 className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          Active Offers &amp; Codes
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Copy a live promotional code below and enter it at checkout. Every discount
          and free-shipping threshold is verified server-side on your final total.
        </p>
      </header>

      <section aria-labelledby="active-coupons-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="active-coupons-heading"
              className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground sm:text-3xl"
            >
              Promotional Codes
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              One-click copy for instant use in your bag or at checkout.
            </p>
          </div>
          <Badge variant="outline" className="tabular">
            {liveCoupons.length + (hasShipFreeInDb ? 0 : 1)} active
          </Badge>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {liveCoupons.map((coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}

          {!hasShipFreeInDb && (
            <article className="flex flex-col justify-between gap-5 rounded-[var(--radius-lg)] border border-border bg-surface p-6 shadow-[var(--shadow-sm)]">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="success">
                    <Truck size={12} aria-hidden="true" />
                    <span>Free Delivery</span>
                  </Badge>
                  <span className="text-xs text-muted-foreground">Always active</span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-foreground">
                    Complimentary Nationwide Shipping
                  </h3>
                  <p className="tabular text-sm leading-relaxed text-muted-foreground">
                    {storePolicies.shipping.freeDeliveryText}. Automatically applied at
                    checkout or via code.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <code className="rounded-[var(--radius-sm)] border border-border bg-muted px-3.5 py-2 font-mono text-sm font-semibold tracking-wider text-foreground">
                  {storePolicies.shipping.freeShippingCode}
                </code>
                <CopyCouponButton code={storePolicies.shipping.freeShippingCode} />
              </div>
            </article>
          )}
        </div>
      </section>

      <section aria-labelledby="how-codes-work-heading" className="space-y-5">
        <h2
          id="how-codes-work-heading"
          className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground sm:text-3xl"
        >
          How to Apply Your Code
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Curate your bag",
              copy: "Select your preferred size and shade across our essentials and add pieces to your shopping bag."
            },
            {
              step: "02",
              title: "Enter code at checkout",
              copy: "Paste your copied promo code into the promotional field inside checkout before confirming."
            },
            {
              step: "03",
              title: "Server-verified savings",
              copy: "Your discount is validated immediately against live rules so the final total shown is exact."
            }
          ].map((item) => (
            <div
              key={item.step}
              className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-5"
            >
              <span className="tabular text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                Step {item.step}
              </span>
              <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.copy}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="offer-products-heading" className="space-y-6 border-t border-border pt-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <Sparkles size={13} aria-hidden="true" className="text-accent" />
              <span>
                {discountedProducts.length > 0 ? "Seasonal Markdowns" : "Promo Eligible"}
              </span>
            </div>
            <h2
              id="offer-products-heading"
              className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground sm:text-3xl"
            >
              {discountedProducts.length > 0
                ? "Marked-Down Pieces"
                : "Featured Pieces for Your Code"}
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              {discountedProducts.length > 0
                ? "Current garments with active price reductions."
                : "Pair your promotional code with these current-season studio staples."}
            </p>
          </div>
          <Button asChild variant="outline" size="md">
            <Link href="/shop">
              <span>Shop full catalog</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {showcaseProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {showcaseProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Tag}
            title="New seasonal drops arriving soon"
            description="Browse the full storefront catalog for incoming essentials."
            action={
              <Button asChild variant="primary" size="md">
                <Link href="/shop">Visit shop</Link>
              </Button>
            }
          />
        )}
      </section>
    </div>
  );
}
