"use client";

import { useMemo, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Price } from "@/components/ui/price";
import {
  getEmptyRecentlyViewed,
  getRecentlyViewedSnapshot,
  subscribeRecentlyViewed
} from "@/lib/ui/recently-viewed";

export type RecentlyViewedProps = {
  currentSlug: string;
};

export function RecentlyViewed({ currentSlug }: RecentlyViewedProps) {
  const allItems = useSyncExternalStore(
    subscribeRecentlyViewed,
    getRecentlyViewedSnapshot,
    getEmptyRecentlyViewed
  );

  const items = useMemo(() => {
    const normalizedCurrent = currentSlug.trim().toLowerCase();
    return allItems.filter((item) => item.slug.trim().toLowerCase() !== normalizedCurrent);
  }, [allItems, currentSlug]);

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="pdp-recently-viewed-heading"
      data-testid="recently-viewed-section"
      className="space-y-6 overflow-x-clip border-t border-border pt-10"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Your History
        </p>
        <h2
          id="pdp-recently-viewed-heading"
          className="font-display mt-1 text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground sm:text-[2rem]"
        >
          Recently Viewed
        </h2>
      </div>

      <div className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0">
        {items.map((item) => (
          <article
            key={item.slug}
            className="w-[62%] max-w-[240px] shrink-0 snap-start sm:w-[40%] lg:w-auto lg:max-w-none"
          >
            <Link href={`/products/${item.slug}`} className="group block space-y-2.5">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-lg)] bg-muted">
                <Image
                  src={item.image || "/elaris-women.jpg"}
                  alt={item.name}
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 25vw, 62vw"
                  className="object-cover object-top transition-transform duration-[var(--dur-slow)] ease-[var(--ease-spring)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>

              <div className="space-y-1">
                {item.category && (
                  <p className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    {item.category}
                  </p>
                )}
                <p className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-accent">
                  {item.name}
                </p>
                <Price
                  amountMinor={item.price}
                  compareAtMinor={item.compareAtPrice}
                  size="sm"
                />
              </div>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
