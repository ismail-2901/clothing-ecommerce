"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpDown } from "lucide-react";
import { InventoryInlineCell } from "@/components/admin/inventory/inventory-inline-cell";
import type {
  AdminInventoryRow,
  InventorySortField
} from "@/components/admin/inventory/inventory-types";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export function InventoryDesktopTable({
  variants,
  selectedIds,
  isAllPageSelected,
  lowStockThreshold,
  editingId,
  editValue,
  isSavingInline,
  inlineError,
  justUpdatedId,
  onToggleAll,
  onToggleOne,
  onSort,
  onStartEdit,
  onChangeEdit,
  onSaveEdit,
  onCancelEdit
}: {
  variants: AdminInventoryRow[];
  selectedIds: Set<string>;
  isAllPageSelected: boolean;
  lowStockThreshold: number;
  editingId: string | null;
  editValue: number | "";
  isSavingInline: boolean;
  inlineError: string | null;
  justUpdatedId: string | null;
  onToggleAll: () => void;
  onToggleOne: (id: string) => void;
  onSort: (field: InventorySortField) => void;
  onStartEdit: (v: AdminInventoryRow) => void;
  onChangeEdit: (val: number | "") => void;
  onSaveEdit: (v: AdminInventoryRow) => void;
  onCancelEdit: () => void;
}) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        <tr>
          <th className="w-12 px-4 py-3">
            <input
              type="checkbox"
              checked={isAllPageSelected}
              onChange={onToggleAll}
              aria-label="Select all SKUs on page"
              className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
            />
          </th>
          <th className="px-4 py-3">
            <button type="button" onClick={() => onSort("name")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
              Product <ArrowUpDown size={12} aria-hidden="true" />
            </button>
          </th>
          <th className="px-4 py-3">
            <button type="button" onClick={() => onSort("sku")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
              SKU <ArrowUpDown size={12} aria-hidden="true" />
            </button>
          </th>
          <th className="px-4 py-3">Variant</th>
          <th className="px-4 py-3">
            <button type="button" onClick={() => onSort("stock")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
              On Hand <ArrowUpDown size={12} aria-hidden="true" />
            </button>
          </th>
          <th className="px-4 py-3">Reserved</th>
          <th className="px-4 py-3">
            <button type="button" onClick={() => onSort("available")} className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer">
              Available <ArrowUpDown size={12} aria-hidden="true" />
            </button>
          </th>
          <th className="px-4 py-3 text-right">Price</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {variants.map((v) => {
          const checked = selectedIds.has(v.id);
          const available = Math.max(0, v.stock - v.reserved);
          return (
            <tr key={v.id} className={checked ? "bg-accent/6" : "transition-colors hover:bg-muted/40"}>
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleOne(v.id)}
                  aria-label={`Select SKU ${v.sku}`}
                  className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
                />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-border bg-muted">
                    {v.productImage && (
                      <Image src={v.productImage} alt={v.productName} fill className="object-cover" sizes="40px" />
                    )}
                  </div>
                  <Link
                    href={`/admin/products/${v.productId}/edit`}
                    className="max-w-[200px] truncate font-medium text-foreground hover:text-accent hover:underline"
                  >
                    {v.productName}
                  </Link>
                </div>
              </td>
              <td className="tabular px-4 py-3 font-mono text-xs text-muted-foreground">{v.sku}</td>
              <td className="px-4 py-3 text-xs text-foreground">
                {v.color} / {v.size}
              </td>
              <td className="px-4 py-3">
                <InventoryInlineCell
                  variant={v}
                  isEditing={editingId === v.id}
                  editValue={editValue}
                  isSaving={isSavingInline}
                  inlineError={editingId === v.id ? inlineError : null}
                  justUpdated={justUpdatedId === v.id}
                  lowStockThreshold={lowStockThreshold}
                  onStart={() => onStartEdit(v)}
                  onChange={onChangeEdit}
                  onSave={() => onSaveEdit(v)}
                  onCancel={onCancelEdit}
                />
              </td>
              <td className="tabular px-4 py-3 text-xs text-muted-foreground">{v.reserved}</td>
              <td className={cn("tabular px-4 py-3 text-xs font-semibold", available <= 0 ? "text-danger" : available <= lowStockThreshold ? "text-warning" : "text-success")}>
                {available}
              </td>
              <td className="tabular px-4 py-3 text-right font-medium text-foreground whitespace-nowrap">
                {formatMoney(v.price)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function InventoryMobileCards({
  variants,
  selectedIds,
  lowStockThreshold,
  editingId,
  editValue,
  isSavingInline,
  inlineError,
  justUpdatedId,
  onToggleOne,
  onStartEdit,
  onChangeEdit,
  onSaveEdit,
  onCancelEdit
}: {
  variants: AdminInventoryRow[];
  selectedIds: Set<string>;
  lowStockThreshold: number;
  editingId: string | null;
  editValue: number | "";
  isSavingInline: boolean;
  inlineError: string | null;
  justUpdatedId: string | null;
  onToggleOne: (id: string) => void;
  onStartEdit: (v: AdminInventoryRow) => void;
  onChangeEdit: (val: number | "") => void;
  onSaveEdit: (v: AdminInventoryRow) => void;
  onCancelEdit: () => void;
}) {
  return (
    <>
      {variants.map((v) => {
        const checked = selectedIds.has(v.id);
        const available = Math.max(0, v.stock - v.reserved);
        return (
          <article key={v.id} className={checked ? "space-y-3 bg-accent/6 p-4" : "space-y-3 p-4"}>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleOne(v.id)}
                aria-label={`Select SKU ${v.sku}`}
                className="mt-1 h-4 w-4 shrink-0 rounded border-border-strong accent-accent cursor-pointer"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{v.productName}</p>
                <p className="tabular font-mono text-xs text-muted-foreground">
                  {v.sku} · {v.color} / {v.size}
                </p>
              </div>
              <p className="tabular shrink-0 text-xs font-semibold text-foreground">
                {formatMoney(v.price)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <InventoryInlineCell
                variant={v}
                isEditing={editingId === v.id}
                editValue={editValue}
                isSaving={isSavingInline}
                inlineError={editingId === v.id ? inlineError : null}
                justUpdated={justUpdatedId === v.id}
                lowStockThreshold={lowStockThreshold}
                onStart={() => onStartEdit(v)}
                onChange={onChangeEdit}
                onSave={() => onSaveEdit(v)}
                onCancel={onCancelEdit}
              />
              <p className="tabular text-xs text-muted-foreground">
                Res: {v.reserved} · Avail:{" "}
                <strong className={available <= 0 ? "text-danger" : available <= lowStockThreshold ? "text-warning" : "text-success"}>
                  {available}
                </strong>
              </p>
            </div>
          </article>
        );
      })}
    </>
  );
}
