"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { CatalogProduct } from "@/features/catalog/data";
import {
  SHOP_PAGE_SIZE,
  buildProductsApiQuery,
  buildShopUrl,
  type ShopDensity,
  type ShopQueryState
} from "@/lib/ui/shop-url";
import { cn } from "@/lib/utils/cn";

type ApiProductPayload = Omit<CatalogProduct, "material" | "care"> & {
  material?: string;
  care?: string;
};

type ProductsApiResponse = {
  products?: ApiProductPayload[];
  total?: number;
  page?: number;
  totalPages?: number;
};

export type LoadMoreGridProps = {
  initialProducts: CatalogProduct[];
  totalCount: number;
  initialPage: number;
  pageSize?: number;
  queryState: ShopQueryState;
  density: ShopDensity;
  emptyState?: ReactNode;
};

export function LoadMoreGrid({
  initialProducts,
  totalCount,
  initialPage,
  pageSize = SHOP_PAGE_SIZE,
  queryState,
  density,
  emptyState
}: LoadMoreGridProps) {
  const pathname = usePathname();
  const [products, setProducts] = useState<CatalogProduct[]>(initialProducts);
  const [page, setPage] = useState<number>(initialPage);
  const [total, setTotal] = useState<number>(totalCount);
  const [loading, setLoading] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (products.length === 0) {
    return (
      emptyState ?? (
        <EmptyState
          title="No apparel pieces found"
          description="Try clearing active filters or exploring another collection."
        />
      )
    );
  }

  const hasMore = !exhausted && products.length < total;

  const handleLoadMore = async () => {
    if (loading || !hasMore) return;

    const nextPage = page + 1;
    setLoading(true);
    setError(null);

    try {
      const qs = buildProductsApiQuery(queryState, nextPage, pageSize);
      const res = await fetch(`/api/products?${qs}`);
      if (!res.ok) {
        throw new Error(`Failed to load page ${nextPage}`);
      }
      const data = (await res.json().catch(() => null)) as ProductsApiResponse | null;
      const incoming = Array.isArray(data?.products) ? data.products : [];
      const normalizedIncoming: CatalogProduct[] = incoming.map((p) => ({
        ...p,
        material: p.material ?? "",
        care: p.care ?? ""
      }));

      let nextCount = products.length;
      setProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const uniqueIncoming = normalizedIncoming.filter((p) => !existingIds.has(p.id));
        nextCount = prev.length + uniqueIncoming.length;
        return uniqueIncoming.length > 0 ? [...prev, ...uniqueIncoming] : prev;
      });

      const nextTotal = typeof data?.total === "number" ? data.total : total;
      setTotal(nextTotal);
      setPage(nextPage);

      const reachedEnd =
        incoming.length === 0 ||
        (typeof data?.totalPages === "number" && nextPage >= data.totalPages) ||
        nextCount >= nextTotal;

      if (reachedEnd) {
        setExhausted(true);
      }

      const targetBase = pathname === "/search" ? "/search" : "/shop";
      const nextUrl = buildShopUrl(
        {
          ...queryState,
          density: targetBase === "/shop" ? density : "cozy",
          page: nextPage
        },
        undefined,
        targetBase
      );
      window.history.replaceState(null, "", nextUrl);
    } catch {
      setError("Could not load additional products. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-w-0 space-y-8">
      <div
        data-testid="shop-product-grid"
        data-density={density}
        className={cn(
          "grid min-w-0",
          density === "compact"
            ? "grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
            : "grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3"
        )}
      >
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} priority={index < 4} />
        ))}
      </div>

      <div className="flex flex-col items-center justify-center gap-3 border-t border-border pt-6 text-center">
        <p className="text-sm text-muted-foreground">
          Showing{" "}
          <span className="tabular font-semibold text-foreground">
            {products.length}
          </span>{" "}
          of{" "}
          <span className="tabular font-semibold text-foreground">{total}</span>{" "}
          {total === 1 ? "product" : "products"}
        </p>

        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}

        {hasMore && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            loading={loading}
            onClick={handleLoadMore}
            className="min-h-[44px] min-w-[200px]"
          >
            Load more
          </Button>
        )}
      </div>
    </div>
  );
}
