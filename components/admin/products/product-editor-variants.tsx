"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import {
  SIZE_CATEGORIES,
  type VariantGroup
} from "@/components/admin/products/product-editor-types";
import { cn } from "@/lib/utils/cn";

function normalizeSizes(selected: string[]): string[] {
  return [
    ...new Set(
      selected
        .flatMap((s) => (s ? s.split(",") : []))
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ];
}

export function ProductEditorVariants({
  groups,
  totalVariants,
  totalStockUnits,
  onAddGroup,
  onRemoveGroup,
  onUpdateGroup
}: {
  groups: VariantGroup[];
  totalVariants: number;
  totalStockUnits: number;
  onAddGroup: () => void;
  onRemoveGroup: (id: string) => void;
  onUpdateGroup: (id: string, field: keyof VariantGroup, value: unknown) => void;
}) {
  return (
    <div className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Variants &amp; Stock Matrix</h2>
          <p className="tabular text-xs text-muted-foreground">
            {totalVariants} {totalVariants === 1 ? "variant" : "variants"} · {totalStockUnits} total units
          </p>
        </div>
        <Button type="button" variant="outline" size="md" onClick={onAddGroup}>
          <Plus size={15} aria-hidden="true" />
          <span>Add Color</span>
        </Button>
      </div>

      <div className="space-y-4">
        {groups.map((group, idx) => {
          const cleanSizes = normalizeSizes(group.sizes);
          return (
            <fieldset
              key={group.id}
              className="space-y-4 rounded-[var(--radius-md)] border border-border bg-muted/30 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Color Group {idx + 1}
                </legend>
                {groups.length > 1 && (
                  <IconButton
                    label={`Remove color group ${idx + 1}`}
                    variant="ghost"
                    onClick={() => onRemoveGroup(group.id)}
                    className="text-danger hover:bg-danger/10"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </IconButton>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  id={`var-color-${group.id}`}
                  label="Color"
                  placeholder="e.g. Obsidian"
                  value={group.color}
                  onChange={(e) => onUpdateGroup(group.id, "color", e.target.value)}
                />
                <Input
                  id={`var-sku-${group.id}`}
                  label="SKU Prefix (Optional)"
                  placeholder="e.g. ELR-LNS"
                  value={group.sku}
                  onChange={(e) => onUpdateGroup(group.id, "sku", e.target.value)}
                />
                <Input
                  id={`var-stock-${group.id}`}
                  type="number"
                  min={0}
                  label="Stock per Size"
                  value={group.stockQuantity}
                  onChange={(e) =>
                    onUpdateGroup(
                      group.id,
                      "stockQuantity",
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                />
                <Input
                  id={`var-price-${group.id}`}
                  type="number"
                  min={0}
                  label="Price Override (BDT)"
                  placeholder="Use base price"
                  value={group.priceOverride ?? ""}
                  onChange={(e) =>
                    onUpdateGroup(
                      group.id,
                      "priceOverride",
                      e.target.value === "" ? undefined : Math.max(0, Number(e.target.value))
                    )
                  }
                />
              </div>

              <div className="space-y-3">
                {Object.entries(SIZE_CATEGORIES).map(([catName, sizes]) => (
                  <div key={catName} className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      {catName}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {sizes.map((sz) => {
                        const active = cleanSizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              const next = active
                                ? cleanSizes.filter((x) => x !== sz)
                                : [...cleanSizes, sz];
                              onUpdateGroup(group.id, "sizes", next);
                            }}
                            className={cn(
                              "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer",
                              active
                                ? "border-foreground bg-foreground text-background"
                                : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                            )}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
