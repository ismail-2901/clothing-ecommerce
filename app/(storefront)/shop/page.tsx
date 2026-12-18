import { Suspense } from "react";
import type { Metadata } from "next";
import { ActiveFilterChips } from "@/components/shop/active-filter-chips";
import { ShopCatalogView } from "@/components/shop/shop-catalog-view";
import { ShopFilters } from "@/components/shop/shop-filters";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getFilteredProducts } from "@/features/catalog/data";
import { getCachedCategories } from "@/lib/cache/db-cache";
import {
  MAX_SSR_PAGES,
  SHOP_PAGE_SIZE,
  parseShopParams,
  resolveCategoryLabel,
  toCatalogFilter
} from "@/lib/ui/shop-url";

export const revalidate = 300; // ISR — 5 min

export const metadata: Metadata = {
  title: "Shop All",
  description: "Browse the complete Elaris clothing collection.",
  alternates: {
    canonical: "/shop"
  }
};

type ShopPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const shopState = parseShopParams(params);
  const ssrPages = Math.min(shopState.page, MAX_SSR_PAGES);

  const [{ products, total }, categories] = await Promise.all([
    getFilteredProducts(toCatalogFilter(shopState), {
      page: 1,
      perPage: SHOP_PAGE_SIZE * ssrPages
    }),
    getCachedCategories()
  ]);

  const totalPages = Math.max(1, Math.ceil(total / SHOP_PAGE_SIZE));
  const loadedPage = Math.min(ssrPages, totalPages);
  const categoryLabel = resolveCategoryLabel(shopState.category, categories);

  const headingTitle = categoryLabel
    ? categoryLabel
    : shopState.q
      ? `Results for “${shopState.q}”`
      : shopState.sort === "newest"
        ? "New Arrivals"
        : "All Products";

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Shop", href: categoryLabel ? "/shop" : undefined },
    ...(categoryLabel ? [{ label: categoryLabel }] : [])
  ];

  return (
    <div className="container-shell min-w-0 space-y-6 py-6 sm:py-8">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs items={breadcrumbItems} />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="font-display text-[2rem] leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
              {headingTitle}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              Tailored silhouettes, breathable natural fibres, and thoughtful finishing details across every season.
            </p>
          </div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            <span className="tabular font-semibold text-foreground">{total}</span>{" "}
            {total === 1 ? "piece" : "pieces"} curated
          </p>
        </div>
      </header>

      <Suspense fallback={null}>
        <ActiveFilterChips state={shopState} categories={categories} />
      </Suspense>

      <div className="min-w-0 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-10">
        <aside
          aria-label="Product filters"
          className="hidden min-w-0 lg:block"
        >
          <Suspense fallback={null}>
            <ShopFilters active={shopState} categories={categories} />
          </Suspense>
        </aside>

        <section aria-label="Product catalog" className="min-w-0">
          <Suspense fallback={null}>
            <ShopCatalogView
              initialProducts={products}
              totalCount={total}
              loadedPage={loadedPage}
              initialState={shopState}
              categories={categories}
            />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
