"use client";

import { SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import type { ShopDensity, ShopSort } from "@/lib/ui/shop-url";

const SORT_OPTIONS: Array<{ value: ShopSort; label: string }> = [
  { value: "featured", label: "Sort: Featured" },
  { value: "newest", label: "Sort: Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" }
];

const DENSITY_OPTIONS: Array<{ value: ShopDensity; label: string }> = [
  { value: "cozy", label: "Cozy" },
  { value: "compact", label: "Compact" }
];

export type ShopControlsProps = {
  totalCount: number;
  sort: ShopSort;
  density: ShopDensity;
  activeFilterCount: number;
  filtersOpen: boolean;
  onOpenFilters: () => void;
  onSortChange: (sort: ShopSort) => void;
  onDensityChange: (density: ShopDensity) => void;
};

export function ShopControls({
  totalCount,
  sort,
  density,
  activeFilterCount,
  filtersOpen,
  onOpenFilters,
  onSortChange,
  onDensityChange
}: ShopControlsProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={onOpenFilters}
          aria-expanded={filtersOpen}
          className="lg:hidden min-h-[44px] min-w-[44px] shrink-0"
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <Badge variant="accent" className="tabular">
              {activeFilterCount}
            </Badge>
          )}
        </Button>

        <p className="text-sm text-muted-foreground">
          <span className="tabular font-semibold text-foreground">{totalCount}</span>{" "}
          {totalCount === 1 ? "product" : "products"}
        </p>
      </div>

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2.5 lg:justify-end lg:gap-3">
        <div className="min-w-0 flex-1 basis-[175px] sm:w-56 sm:flex-initial">
          <Select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as ShopSort)}
            options={SORT_OPTIONS}
          />
        </div>

        <Segmented
          label="Grid density"
          value={density}
          onChange={onDensityChange}
          options={DENSITY_OPTIONS}
          className="shrink-0"
        />
      </div>
    </div>
  );
}
