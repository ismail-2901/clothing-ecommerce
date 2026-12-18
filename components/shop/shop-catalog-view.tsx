"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { LoadMoreGrid } from "@/components/shop/load-more-grid";
import { ShopControls } from "@/components/shop/shop-controls";
import { ShopFilterDrawer } from "@/components/shop/shop-filter-drawer";
import type { CategoryFilterItem } from "@/components/shop/shop-filters";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { CatalogProduct } from "@/features/catalog/data";
import {
  DEFAULT_SHOP_STATE,
  SHOP_PAGE_SIZE,
  applyShopStatePatch,
  buildShopUrl,
  countActiveFilters,
  getFilterKey,
  parseShopParams,
  type ShopDensity,
  type ShopQueryState,
  type ShopSort
} from "@/lib/ui/shop-url";

export type ShopCatalogViewProps = {
  initialProducts: CatalogProduct[];
  totalCount: number;
  loadedPage: number;
  initialState: ShopQueryState;
  categories?: CategoryFilterItem[];
};

export function ShopCatalogView({
  initialProducts,
  totalCount,
  loadedPage,
  initialState,
  categories
}: ShopCatalogViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState<ShopQueryState>(initialState);

  const paramRecord: Record<string, string | undefined> = {};
  searchParams.forEach((value, key) => {
    if (!(key in paramRecord)) {
      paramRecord[key] = value;
    }
  });
  const parsedFromUrl = parseShopParams(paramRecord);
  const liveState: ShopQueryState = {
    ...initialState,
    density: parsedFromUrl.density,
    page: parsedFromUrl.page
  };

  const activeFilterCount = countActiveFilters(initialState);
  const filterKey = getFilterKey(initialState);

  const handleOpenFilters = () => {
    setDraft(liveState);
    setDrawerOpen(true);
  };

  const handleSortChange = (nextSort: ShopSort) => {
    const next = applyShopStatePatch(liveState, { sort: nextSort });
    router.push(buildShopUrl(next, liveState));
  };

  const handleDensityChange = (nextDensity: ShopDensity) => {
    if (nextDensity === liveState.density) return;
    const nextUrl = buildShopUrl({ ...liveState, density: nextDensity });
    window.history.replaceState(null, "", nextUrl);
  };

  const handleResetDraft = () => {
    setDraft({
      ...DEFAULT_SHOP_STATE,
      sort: liveState.sort,
      density: liveState.density
    });
  };

  const handleApplyDraft = () => {
    const target: ShopQueryState = {
      ...draft,
      density: liveState.density
    };
    setDrawerOpen(false);
    router.push(buildShopUrl(target, liveState));
  };

  return (
    <div className="min-w-0 space-y-6">
      <ShopControls
        totalCount={totalCount}
        sort={initialState.sort}
        density={liveState.density}
        activeFilterCount={activeFilterCount}
        filtersOpen={drawerOpen}
        onOpenFilters={handleOpenFilters}
        onSortChange={handleSortChange}
        onDensityChange={handleDensityChange}
      />

      <ShopFilterDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        draft={draft}
        onDraftChange={setDraft}
        onReset={handleResetDraft}
        onApply={handleApplyDraft}
        categories={categories}
      />

      <LoadMoreGrid
        key={filterKey}
        initialProducts={initialProducts}
        totalCount={totalCount}
        initialPage={loadedPage}
        pageSize={SHOP_PAGE_SIZE}
        queryState={initialState}
        density={liveState.density}
        emptyState={
          <EmptyState
            icon={SlidersHorizontal}
            title="No matching pieces found"
            description="Try clearing one or more filters, or browse the complete collection."
            action={
              <Button asChild variant="outline" size="md" className="min-h-[44px]">
                <Link href="/shop">Clear all filters</Link>
              </Button>
            }
          />
        }
      />
    </div>
  );
}
