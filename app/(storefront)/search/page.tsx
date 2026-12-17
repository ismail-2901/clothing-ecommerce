import type { Metadata } from "next";
import { SearchExperience } from "@/components/shop/search-experience";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { getFilteredProducts, type CatalogProduct } from "@/features/catalog/data";
import {
  MAX_SSR_PAGES,
  SHOP_PAGE_SIZE,
  parseShopParams
} from "@/lib/ui/shop-url";

export const metadata: Metadata = {
  title: "Search – Elaris",
  description: "Search the Elaris collection."
};

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const parsed = parseShopParams(params);
  const q = parsed.q;
  const ssrPages = Math.min(parsed.page, MAX_SSR_PAGES);

  const { products, total } = q
    ? await getFilteredProducts({ q }, { page: 1, perPage: SHOP_PAGE_SIZE * ssrPages })
    : { products: [] as CatalogProduct[], total: 0 };

  const totalPages = Math.max(1, Math.ceil(total / SHOP_PAGE_SIZE));
  const loadedPage = q ? Math.min(ssrPages, totalPages) : 1;

  return (
    <div className="container-shell min-w-0 space-y-6 py-6 sm:py-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Search" }]} />
      <SearchExperience
        key={`${q}|${loadedPage}`}
        initialQuery={q}
        initialProducts={products}
        initialTotal={total}
        initialLoadedPage={loadedPage}
      />
    </div>
  );
}
