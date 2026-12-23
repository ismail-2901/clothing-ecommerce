"use client";

import { Check, Edit2, X } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { Spinner } from "@/components/ui/spinner";
import type { AdminInventoryRow } from "@/components/admin/inventory/inventory-types";
import { cn } from "@/lib/utils/cn";

export function InventoryInlineCell({
  variant,
  isEditing,
  editValue,
  isSaving,
  inlineError,
  justUpdated,
  lowStockThreshold,
  onStart,
  onChange,
  onSave,
  onCancel
}: {
  variant: AdminInventoryRow;
  isEditing: boolean;
  editValue: number | "";
  isSaving: boolean;
  inlineError: string | null;
  justUpdated: boolean;
  lowStockThreshold: number;
  onStart: () => void;
  onChange: (val: number | "") => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  if (isEditing) {
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={variant.reserved}
            value={editValue}
            autoFocus
            aria-label={`Stock quantity for ${variant.sku}`}
            onChange={(e) =>
              onChange(e.target.value === "" ? "" : Math.max(0, parseInt(e.target.value, 10) || 0))
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSave();
              } else if (e.key === "Escape") {
                onCancel();
              }
            }}
            className="tabular h-11 w-20 rounded-md border border-border-strong bg-surface px-2.5 text-base text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <IconButton
            label={`Save stock for ${variant.sku}`}
            variant="outline"
            disabled={isSaving}
            onClick={onSave}
            className="border-accent bg-accent text-accent-foreground hover:opacity-90"
          >
            {isSaving ? <Spinner size="sm" /> : <Check size={15} aria-hidden="true" />}
          </IconButton>
          <IconButton
            label="Cancel edit"
            variant="ghost"
            disabled={isSaving}
            onClick={onCancel}
          >
            <X size={15} aria-hidden="true" />
          </IconButton>
        </div>
        {inlineError && (
          <p role="alert" className="text-xs text-danger">
            {inlineError}
          </p>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onStart}
      className={cn(
        "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer",
        justUpdated
          ? "border-success/35 bg-success/12 text-success"
          : variant.stock <= 0
            ? "border-danger/30 bg-danger/10 text-danger hover:bg-danger/15"
            : variant.stock <= lowStockThreshold
              ? "border-warning/30 bg-warning/10 text-warning hover:bg-warning/15"
              : "border-border bg-surface text-foreground hover:border-border-strong hover:bg-muted"
      )}
    >
      <span className="tabular">{variant.stock}</span>
      <Edit2 size={12} aria-hidden="true" className="opacity-70" />
    </button>
  );
}
