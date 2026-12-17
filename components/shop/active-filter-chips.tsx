"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import {
  applyShopStatePatch,
  buildShopUrl,
  countActiveFilters,
  formatPriceLabel,
  resolveCategoryLabel,
  type CategoryFilterItem,
  type ShopQueryState
} from "@/lib/ui/shop-url";

export type ActiveFilterChipsProps = {
  state: ShopQueryState;
  categories?: CategoryFilterItem[];
};

type FilterChipEntry = {
  key: string;
  label: string;
  ariaLabel: string;
  patch: Partial<ShopQueryState>;
};

export function ActiveFilterChips({ state, categories }: ActiveFilterChipsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const liveDensity =
    searchParams.get("density") === "compact" ? "compact" : state.density;
  const activeCount = countActiveFilters(state);

  if (activeCount === 0) {
    return null;
  }

  const baseState: ShopQueryState = { ...state, density: liveDensity };

  const chips: FilterChipEntry[] = [];
  if (state.category) {
    const categoryLabel = resolveCategoryLabel(state.category, categories);
    chips.push({
      key: "category",
      label: `Category: ${categoryLabel}`,
      ariaLabel: `Remove category filter ${categoryLabel}`,
      patch: { category: "" }
    });
  }
  if (state.inStock) {
    chips.push({
      key: "inStock",
      label: "In stock only",
      ariaLabel: "Remove in stock filter",
      patch: { inStock: false }
    });
  }
  if (state.size) {
    chips.push({
      key: "size",
      label: `Size: ${state.size}`,
      ariaLabel: `Remove size filter ${state.size}`,
      patch: { size: "" }
    });
  }
  if (state.color) {
    chips.push({
      key: "color",
      label: `Colour: ${state.color}`,
      ariaLabel: `Remove colour filter ${state.color}`,
      patch: { color: "" }
    });
  }
  if (state.price) {
    const priceLabel = formatPriceLabel(state.price);
    chips.push({
      key: "price",
      label: `Price: ${priceLabel}`,
      ariaLabel: `Remove price filter ${priceLabel}`,
      patch: { price: "" }
    });
  }
  if (state.q) {
    chips.push({
      key: "q",
      label: `Search: "${state.q}"`,
      ariaLabel: `Remove search filter ${state.q}`,
      patch: { q: "" }
    });
  }

  const removeChip = (patch: Partial<ShopQueryState>) => {
    const next = applyShopStatePatch(baseState, patch);
    router.push(buildShopUrl(next, baseState));
  };

  const clearAll = () => {
    const next = applyShopStatePatch(baseState, {
      category: "",
      size: "",
      color: "",
      price: "",
      q: "",
      inStock: false
    });
    router.push(buildShopUrl(next, baseState));
  };

  return (
    <div
      role="region"
      aria-label="Active filters"
      className="glass sticky top-[62px] lg:top-[66px] z-30 min-w-0 rounded-[var(--radius-lg)] px-3.5 py-2.5 sm:px-4"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Active
        </span>

        {chips.map((chip) => (
          <Chip
            key={chip.key}
            selected
            onClick={() => removeChip(chip.patch)}
            aria-label={chip.ariaLabel}
            className="max-w-full px-3.5"
          >
            <span className="truncate">{chip.label}</span>
            <X size={14} aria-hidden="true" className="shrink-0" />
          </Chip>
        ))}

        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={clearAll}
          className="ml-auto min-h-[44px] shrink-0 px-3 text-xs font-semibold uppercase tracking-[0.12em]"
        >
          Clear all
        </Button>
      </div>
    </div>
  );
}
