import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type CategoryTile = {
  label: string;
  kicker: string;
  href: string;
  image: string;
  alt: string;
  objectPosition?: string;
};

const DEFAULT_CATEGORY_TILES: CategoryTile[] = [
  {
    label: "Women",
    kicker: "Capsule",
    href: "/shop?category=women",
    image: "/elaris-women.jpg",
    alt: "Women's tailored apparel collection",
    objectPosition: "object-[center_12%]"
  },
  {
    label: "Men",
    kicker: "Signature",
    href: "/shop?category=men",
    image: "/elaris-men.jpg",
    alt: "Men's essential streetwear collection",
    objectPosition: "object-[center_14%]"
  },
  {
    label: "Accessories",
    kicker: "Finishing",
    href: "/shop?category=accessories",
    image: "/elaris-accessories.jpg",
    alt: "Curated fashion accessories",
    objectPosition: "object-center"
  },
  {
    label: "Best Deals",
    kicker: "Seasonal Edit",
    href: "/offers",
    image: "/elaris-deals.jpg",
    alt: "Seasonal offers and promotions",
    objectPosition: "object-center"
  }
];

export function CategoryRail({ tiles = DEFAULT_CATEGORY_TILES }: { tiles?: CategoryTile[] }) {
  return (
    <section
      aria-labelledby="home-categories-heading"
      className="overflow-x-clip border-b border-border bg-background py-12 sm:py-16"
    >
      <div className="container-shell">
        <div className="mb-7 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Explore Collections
            </p>
            <h2
              id="home-categories-heading"
              className="font-display mt-1 text-[1.75rem] leading-[1.1] tracking-[-0.02em] text-foreground sm:text-4xl"
            >
              Curated Departments
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] w-fit items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-accent"
          >
            <span>Explore All</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
          {tiles.map((tile) => (
            <Link
              key={tile.label}
              href={tile.href}
              className="group block w-[72%] shrink-0 snap-start overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface transition-shadow duration-200 hover:shadow-[var(--shadow-md)] sm:w-[42%] lg:w-auto"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                <Image
                  src={tile.image}
                  alt={tile.alt}
                  fill
                  className={cn(
                    "object-cover transition-transform duration-500 ease-[var(--ease-spring)] group-hover:scale-[1.03]",
                    tile.objectPosition || "object-top"
                  )}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 42vw, 72vw"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-background/80 via-background/30 to-transparent"
                />
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface/95 px-3.5 py-2.5 shadow-[var(--shadow-sm)]">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {tile.kicker}
                    </span>
                    <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
                      {tile.label}
                    </h3>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
