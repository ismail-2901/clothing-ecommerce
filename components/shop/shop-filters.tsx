"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { Switch } from "@/components/ui/switch";
import { getSwatchColor } from "@/lib/ui/product-card";
import {
  COLOR_OPTIONS,
  PRICE_PRESETS,
  SIZE_OPTIONS,
  applyShopStatePatch,
  buildShopUrl,
  normalizeCategoryTree,
  type CategoryFilterItem,
  type ShopQueryState
} from "@/lib/ui/shop-url";
import { cn } from "@/lib/utils/cn";

export type { CategoryFilterItem };

export type ShopFiltersProps = {
  active: ShopQueryState;
  categories?: CategoryFilterItem[];
  onChangeState?: (next: ShopQueryState) => void;
};

export function ShopFilters({
  active,
  categories,
  onChangeState
}: ShopFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const liveDensity =
    searchParams.get("density") === "compact" ? "compact" : active.density;

  const updateFilter = useCallback(
    (patch: Partial<ShopQueryState>) => {
      const baseState: ShopQueryState = { ...active, density: liveDensity };
      const next = applyShopStatePatch(baseState, patch);
      if (onChangeState) {
        onChangeState(next);
      } else {
        router.push(buildShopUrl(next, baseState));
      }
    },
    [active, liveDensity, onChangeState, router]
  );

  const tree = normalizeCategoryTree(categories);

  return (
    <div className="space-y-6">
      <section aria-label="Filter by category" className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Categories
        </h2>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateFilter({ category: "" })}
            aria-pressed={!active.category}
            className={cn(
              "flex min-h-[44px] w-full items-center justify-between rounded-[var(--radius-md)] px-3 text-left text-sm transition-colors cursor-pointer",
              !active.category
                ? "bg-foreground text-background font-semibold"
                : "text-foreground/85 hover:bg-muted font-medium"
            )}
          >
            <span>All</span>
            {!active.category && <Check size={15} aria-hidden="true" />}
          </button>

          {tree.map((cat) => {
            const isParentActive = active.category === cat.slug;
            const children = cat.children ?? [];
            const hasActiveChild = children.some((ch) => active.category === ch.slug);

            return (
              <div key={cat.slug} className="space-y-1">
                <button
                  type="button"
                  onClick={() => updateFilter({ category: isParentActive ? "" : cat.slug })}
                  aria-pressed={isParentActive}
                  className={cn(
                    "flex min-h-[44px] w-full items-center justify-between rounded-[var(--radius-md)] px-3 text-left text-sm transition-colors cursor-pointer",
                    isParentActive
                      ? "bg-foreground text-background font-semibold"
                      : hasActiveChild
                        ? "bg-muted text-foreground font-semibold"
                        : "text-foreground/85 hover:bg-muted font-medium"
                  )}
                >
                  <span>{cat.name}</span>
                  {isParentActive && <Check size={15} aria-hidden="true" />}
                </button>

                {children.length > 0 && (
                  <div className="ml-3 space-y-1 border-l border-border pl-3">
                    {children.map((sub) => {
                      const isSubActive = active.category === sub.slug;
                      return (
                        <button
                          key={sub.slug}
                          type="button"
                          onClick={() =>
                            updateFilter({ category: isSubActive ? "" : sub.slug })
                          }
                          aria-pressed={isSubActive}
                          className={cn(
                            "flex min-h-[44px] w-full items-center justify-between rounded-[var(--radius-md)] px-3 text-left text-sm transition-colors cursor-pointer",
                            isSubActive
                              ? "bg-foreground text-background font-semibold"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground font-medium"
                          )}
                        >
                          <span>{sub.name}</span>
                          {isSubActive && <Check size={15} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section
        aria-label="Filter by availability"
        className="border-t border-border pt-5"
      >
        <Switch
          checked={active.inStock}
          onCheckedChange={(checked) => updateFilter({ inStock: checked })}
          label="In stock only"
          description="Show pieces with available sizes"
        />
      </section>

      <section aria-label="Filter by size" className="space-y-3 border-t border-border pt-5">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Size
        </h2>
        <div className="flex flex-wrap gap-2">
          {SIZE_OPTIONS.map((size) => {
            const isActive = active.size.toLowerCase() === size.toLowerCase();
            return (
              <Chip
                key={size}
                selected={isActive}
                onClick={() => updateFilter({ size: isActive ? "" : size })}
              >
                {size}
              </Chip>
            );
          })}
        </div>
      </section>

      <section aria-label="Filter by colour" className="space-y-3 border-t border-border pt-5">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Colour
        </h2>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map((color) => {
            const isActive = active.color.toLowerCase() === color.toLowerCase();
            return (
              <Chip
                key={color}
                selected={isActive}
                onClick={() => updateFilter({ color: isActive ? "" : color })}
                className="px-3.5"
              >
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-border-strong/70"
                  style={{ backgroundColor: getSwatchColor(color) }}
                />
                <span>{color}</span>
              </Chip>
            );
          })}
        </div>
      </section>

      <section aria-label="Filter by price" className="space-y-2.5 border-t border-border pt-5">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Price Range
        </h2>
        <div className="space-y-1">
          {PRICE_PRESETS.map((step) => {
            const isActive = active.price === step.value;
            return (
              <button
                key={step.value || "any"}
                type="button"
                onClick={() =>
                  updateFilter({ price: isActive && step.value ? "" : step.value })
                }
                aria-pressed={isActive}
                className={cn(
                  "flex min-h-[44px] w-full items-center justify-between rounded-[var(--radius-md)] px-3 text-left text-sm transition-colors cursor-pointer",
                  isActive
                    ? "bg-foreground text-background font-semibold"
                    : "text-foreground/85 hover:bg-muted font-medium"
                )}
              >
                <span>{step.label}</span>
                {isActive && <Check size={15} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
