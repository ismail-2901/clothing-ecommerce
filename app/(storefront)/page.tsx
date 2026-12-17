import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Feather, RotateCcw, ShieldCheck, Tag, Truck } from "lucide-react";
import { CategoryRail } from "@/components/home/category-rail";
import { EditorialSplit } from "@/components/home/editorial-split";
import { HeroSlider } from "@/components/home/hero-slider";
import { NewsletterStrip } from "@/components/home/newsletter-strip";
import { ProductRail } from "@/components/home/product-rail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { storePolicies } from "@/config/store";
import { getFilteredProducts } from "@/features/catalog/data";
import { getCachedActiveCoupons, getCachedHeroSlides } from "@/lib/cache/db-cache";
import { formatMoney } from "@/lib/utils/money";

export const metadata: Metadata = {
  alternates: {
    canonical: "/"
  }
};

export const revalidate = 300; // ISR — regenerate every 5 minutes

function formatCouponHighlight(coupon: {
  type: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  value: number;
}): string {
  if (coupon.type === "PERCENTAGE") return `${coupon.value}% Off`;
  if (coupon.type === "FIXED_AMOUNT") return `${formatMoney(coupon.value)} Off`;
  return "Free Delivery";
}

export default async function HomePage() {
  const [{ products: newArrivals }, heroSlides, activeCoupons] = await Promise.all([
    getFilteredProducts({}, { page: 1, perPage: 8 }),
    getCachedHeroSlides(),
    getCachedActiveCoupons()
  ]);

  const leadOffer = activeCoupons[0] ?? null;

  const trustPillars = [
    {
      icon: Truck,
      title: "Nationwide Delivery",
      description: `${storePolicies.shipping.freeDeliveryText} (${storePolicies.shipping.standardDeliveryRange}).`
    },
    {
      icon: RotateCcw,
      title: `${storePolicies.returns.days}-Day Easy Returns`,
      description: `Effortless size exchanges and returns within ${storePolicies.returns.days} days of delivery.`
    },
    {
      icon: ShieldCheck,
      title: "Cash On Delivery",
      description:
        "Pay securely at your doorstep across Bangladesh or via trusted digital wallets."
    },
    {
      icon: Feather,
      title: "Artisanal Craft",
      description:
        "Breathable organic cotton blends and high-density tailoring built to last."
    }
  ];

  return (
    <div>
      {/* 1. Campaign Hero */}
      <HeroSlider slides={heroSlides.length > 0 ? heroSlides : undefined} />

      {/* 2. Category Tiles Rail */}
      <CategoryRail />

      {/* 3. "New In" Swipeable Rail */}
      <ProductRail
        products={newArrivals}
        kicker="New Arrivals"
        title="New In"
        viewAllHref="/shop?sort=newest"
        viewAllLabel="Shop New In"
      />

      {/* 4. Editorial Lookbook Split */}
      <EditorialSplit />

      {/* 5. Active Offers Strip */}
      <section
        aria-label="Active offers"
        className="border-b border-border bg-background py-10 sm:py-12"
      >
        <div className="container-shell">
          <div className="flex flex-col justify-between gap-6 rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-sm)] sm:p-8 lg:flex-row lg:items-center lg:p-10">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent">
                  <Tag size={12} aria-hidden="true" />
                  <span>
                    {leadOffer ? formatCouponHighlight(leadOffer) : "Seasonal Privileges"}
                  </span>
                </Badge>
                {activeCoupons.slice(0, 3).map((coupon) => (
                  <Badge key={coupon.id} variant="outline" className="font-mono">
                    {coupon.code}
                  </Badge>
                ))}
              </div>

              <h2
                id="home-offers-heading"
                className="font-display text-[1.75rem] leading-[1.1] tracking-[-0.02em] text-foreground sm:text-4xl"
              >
                {leadOffer ? leadOffer.title : "Curated Offers & Member Codes"}
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                {leadOffer
                  ? `Apply code ${leadOffer.code} at checkout${
                      activeCoupons.length > 1
                        ? ` — plus ${activeCoupons.length - 1} more active promotion${
                            activeCoupons.length - 1 > 1 ? "s" : ""
                          } live now.`
                        : " for instant server-verified savings."
                    }`
                  : `${storePolicies.shipping.freeDeliveryText}. Explore current seasonal codes and checkout privileges.`}
              </p>
            </div>

            <div className="shrink-0">
              <Button asChild variant="secondary" size="lg">
                <Link href="/offers">
                  <span>Explore Active Offers</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Trust Row */}
      <section
        aria-labelledby="home-trust-heading"
        className="bg-background py-12 sm:py-14"
      >
        <div className="container-shell">
          <h2 id="home-trust-heading" className="sr-only">
            Why Shop With Elaris
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
            {trustPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex flex-col items-center rounded-[var(--radius-md)] border border-border bg-surface p-5 text-center"
                >
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted text-foreground">
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Newsletter Signup */}
      <NewsletterStrip />
    </div>
  );
}
