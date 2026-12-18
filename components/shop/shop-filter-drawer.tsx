"use client";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import {
  ShopFilters,
  type CategoryFilterItem
} from "@/components/shop/shop-filters";
import { countActiveFilters, type ShopQueryState } from "@/lib/ui/shop-url";

export type ShopFilterDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: ShopQueryState;
  onDraftChange: (next: ShopQueryState) => void;
  onReset: () => void;
  onApply: () => void;
  categories?: CategoryFilterItem[];
};

export function ShopFilterDrawer({
  open,
  onOpenChange,
  draft,
  onDraftChange,
  onReset,
  onApply,
  categories
}: ShopFilterDrawerProps) {
  const draftCount = countActiveFilters(draft);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side="bottom"
      title="Filter Collection"
      description="Refine by category, availability, size, colour, or price."
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onReset}
            className="min-h-[44px] flex-1"
          >
            Reset
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={onApply}
            className="min-h-[44px] flex-[1.5]"
          >
            {draftCount > 0 ? `Apply filters (${draftCount})` : "Apply filters"}
          </Button>
        </div>
      }
    >
      <ShopFilters
        active={draft}
        categories={categories}
        onChangeState={onDraftChange}
      />
    </Sheet>
  );
}
