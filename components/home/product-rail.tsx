import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import type { CatalogProduct } from "@/features/catalog/data";

export type ProductRailProps = {
  products: CatalogProduct[];
  kicker?: string;
  title?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
};

export function ProductRail({
  products,
  kicker = "Curated Arrivals",
  title = "New In",
  viewAllHref = "/shop?sort=newest",
  viewAllLabel = "View All"
}: ProductRailProps) {
  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby="home-new-in-heading"
      className="overflow-x-clip border-b border-border bg-background py-12 sm:py-16"
    >
      <div className="container-shell">
        <div className="mb-7 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {kicker}
            </p>
            <h2
              id="home-new-in-heading"
              className="font-display mt-1 text-[1.75rem] leading-[1.1] tracking-[-0.02em] text-foreground sm:text-4xl"
            >
              {title}
            </h2>
          </div>
          <Link
            href={viewAllHref}
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-accent"
          >
            <span>{viewAllLabel}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[66%] shrink-0 snap-start sm:w-[42%] lg:w-auto"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
