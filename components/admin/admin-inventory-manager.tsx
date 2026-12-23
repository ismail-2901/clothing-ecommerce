"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Package,
  Plus,
  X
} from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSearchInput } from "@/components/admin/admin-search-input";
import { InventoryBulkDialogs } from "@/components/admin/inventory/inventory-bulk-dialogs";
import {
  InventoryDesktopTable,
  InventoryMobileCards
} from "@/components/admin/inventory/inventory-table";
import type {
  AdminInventoryRow,
  BulkConfirmMode,
  BulkConfirmState,
  BulkExecutionState,
  InventorySortField
} from "@/components/admin/inventory/inventory-types";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

export type { AdminInventoryRow };

export function AdminInventoryManager({
  variants,
  totalSKUs,
  inStockCount,
  lowStockCount,
  outOfStockCount,
  lowStockThreshold = 5,
  currentStatus,
  searchQuery,
  page = 1,
  totalPages = 1
}: {
  variants: AdminInventoryRow[];
  totalSKUs: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockThreshold?: number;
  currentStatus?: string;
  searchQuery?: string;
  page?: number;
  totalPages?: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [, startTransition] = useTransition();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDialogMode, setBulkDialogMode] = useState<BulkConfirmMode | null>(null);
  const [bulkQtyInput, setBulkQtyInput] = useState<number | "">("");
  const [bulkReasonInput, setBulkReasonInput] = useState("");
  const [bulkValidationError, setBulkValidationError] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<BulkConfirmState | null>(null);
  const [bulkResult, setBulkResult] = useState<BulkExecutionState | null>(null);
  const [isBulkExecuting, setIsBulkExecuting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<number | "">("");
  const [isSavingInline, setIsSavingInline] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [justUpdatedId, setJustUpdatedId] = useState<string | null>(null);

  const [sortField, setSortField] = useState<InventorySortField>("stock");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const pageVariantIds = useMemo(() => variants.map((v) => v.id), [variants]);
  const isAllPageSelected =
    pageVariantIds.length > 0 && pageVariantIds.every((id) => selectedIds.has(id));

  const sortedVariants = useMemo(() => {
    return [...variants].sort((a, b) => {
      const cmp =
        sortField === "name"
          ? a.productName.localeCompare(b.productName)
          : sortField === "sku"
            ? a.sku.localeCompare(b.sku)
            : sortField === "stock"
              ? a.stock - b.stock
              : Math.max(0, a.stock - a.reserved) - Math.max(0, b.stock - b.reserved);
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [variants, sortField, sortOrder]);

  function toggleSort(field: InventorySortField) {
    if (sortField === field) setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    else {
      setSortField(field);
      setSortOrder("asc");
    }
  }

  function toggleSelectAllPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isAllPageSelected) pageVariantIds.forEach((id) => next.delete(id));
      else pageVariantIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function saveInlineEdit(variant: AdminInventoryRow) {
    if (editValue === "" || !Number.isInteger(Number(editValue)) || Number(editValue) < 0) {
      return setInlineError("Enter a whole number >= 0.");
    }
    const newStock = Number(editValue);
    if (newStock < variant.reserved) {
      return setInlineError(`Min ${variant.reserved} (reserved).`);
    }
    if (newStock === variant.stock) {
      setEditingId(null);
      return;
    }

    setIsSavingInline(true);
    setInlineError(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: variant.id,
          stockQuantity: newStock,
          expectedCurrentStock: variant.stock
        })
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        return setInlineError(data?.error ?? "Failed to update stock.");
      }

      setEditingId(null);
      setJustUpdatedId(variant.id);
      window.setTimeout(() => setJustUpdatedId(null), 2200);
      toast({ title: "Stock updated", description: `${variant.sku}: ${newStock} units`, tone: "success" });
      startTransition(() => router.refresh());
    } catch {
      setInlineError("Network error updating stock.");
    } finally {
      setIsSavingInline(false);
    }
  }

  function prepareBulkAction(mode: BulkConfirmMode) {
    if (bulkQtyInput === "" || !Number.isInteger(Number(bulkQtyInput))) {
      return setBulkValidationError("Enter a valid integer quantity.");
    }
    const qty = Number(bulkQtyInput);
    if (mode === "ADD" && qty <= 0) {
      return setBulkValidationError("Add quantity must be at least 1.");
    }
    if (mode === "SET" && qty < 0) {
      return setBulkValidationError("Stock quantity cannot be negative.");
    }
    setBulkValidationError(null);

    const eligible: Array<{ variant: AdminInventoryRow; newStock: number }> = [];
    const ineligible: Array<{ variant: AdminInventoryRow; reason: string }> = [];
    for (const v of variants.filter((row) => selectedIds.has(row.id))) {
      const projected = mode === "SET" ? qty : v.stock + qty;
      if (projected < 0) ineligible.push({ variant: v, reason: `Would become negative (${projected})` });
      else if (projected < v.reserved) ineligible.push({ variant: v, reason: `Below reserved (${v.reserved})` });
      else eligible.push({ variant: v, newStock: projected });
    }

    setConfirmDialog({ mode, quantity: qty, reason: bulkReasonInput.trim(), eligible, ineligible });
    setBulkDialogMode(null);
  }

  async function executeBulk() {
    if (!confirmDialog || confirmDialog.eligible.length === 0) return;
    setIsBulkExecuting(true);
    try {
      const res = await fetch("/api/admin/inventory/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: confirmDialog.eligible.map(({ variant }) => ({
            variantId: variant.id,
            mode: confirmDialog.mode,
            quantity: confirmDialog.quantity
          })),
          reason: confirmDialog.reason || undefined
        })
      });
      const data = (await res.json().catch(() => null)) as (BulkExecutionState & { error?: string }) | null;
      if (!res.ok || !data) {
        return toast({
          title: "Bulk update failed",
          description: data?.error ?? "Unable to adjust stock.",
          tone: "danger"
        });
      }

      setConfirmDialog(null);
      setBulkResult(data);
      setSelectedIds(new Set());
      toast({
        title: "Inventory updated",
        description: `${data.succeeded} succeeded · ${data.failed} failed`,
        tone: data.failed > 0 ? "danger" : "success"
      });
      startTransition(() => router.refresh());
    } catch {
      toast({ title: "Network error", description: "Unable to complete bulk update.", tone: "danger" });
    } finally {
      setIsBulkExecuting(false);
    }
  }

  function buildHref(overrides: { status?: string; page?: number }) {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    const nextStatus = overrides.status !== undefined ? overrides.status : currentStatus;
    if (nextStatus) params.set("status", nextStatus);
    if (overrides.page && overrides.page > 1) params.set("page", String(overrides.page));
    const qs = params.toString();
    return `/admin/inventory${qs ? `?${qs}` : ""}`;
  }

  const tabs = [
    { label: "All SKUs", value: "", count: totalSKUs },
    { label: "In Stock", value: "in", count: inStockCount },
    { label: "Low Stock", value: "low", count: lowStockCount },
    { label: "Out of Stock", value: "out", count: outOfStockCount }
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Commerce"
        title="Inventory"
        description="Inline SKU stock control, reservation tracking, and batch replenishment."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Inventory" }]}
        actions={
          <Button asChild variant="outline" size="md">
            <a href="/api/admin/export/inventory" download>
              <Download size={15} aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </Button>
        }
      />

      <section aria-label="Inventory metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard label="Total SKUs" value={totalSKUs} icon={<Boxes size={17} />} />
        <AdminKpiCard label="Healthy Stock" value={inStockCount} tone="success" href="/admin/inventory?status=in" icon={<CheckCircle2 size={17} />} />
        <AdminKpiCard label="Low Stock" value={lowStockCount} hint={`<= ${lowStockThreshold} units`} tone="warning" href="/admin/inventory?status=low" icon={<AlertTriangle size={17} />} />
        <AdminKpiCard label="Out of Stock" value={outOfStockCount} tone="danger" href="/admin/inventory?status=out" icon={<Package size={17} />} />
      </section>

      <div className="w-full sm:max-w-md">
        <AdminSearchInput placeholder="Search SKU, product, color, or size…" />
      </div>

      <AdminDataTable
        toolbar={
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const active = (currentStatus || "") === tab.value;
              return (
                <Link
                  key={tab.label}
                  href={buildHref({ status: tab.value, page: 1 })}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className={cn("tabular rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-background/20 text-background" : "bg-muted text-foreground")}>
                    {tab.count}
                  </span>
                </Link>
              );
            })}
          </div>
        }
        bulkBar={
          selectedIds.size > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="tabular rounded-full bg-foreground px-2.5 py-1 text-xs font-semibold text-background">
                  {selectedIds.size} selected
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                >
                  <X size={14} aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setBulkQtyInput("");
                    setBulkReasonInput("");
                    setBulkValidationError(null);
                    setBulkDialogMode("ADD");
                  }}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Replenish (+Units)</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setBulkQtyInput("");
                    setBulkReasonInput("");
                    setBulkValidationError(null);
                    setBulkDialogMode("SET");
                  }}
                >
                  Set Exact Stock
                </Button>
              </div>
            </div>
          ) : undefined
        }
        isEmpty={variants.length === 0}
        empty={<EmptyState icon={Boxes} title="No variants match" description="Try clearing your search or status filter." />}
        desktopTable={
          <InventoryDesktopTable
            variants={sortedVariants}
            selectedIds={selectedIds}
            isAllPageSelected={isAllPageSelected}
            lowStockThreshold={lowStockThreshold}
            editingId={editingId}
            editValue={editValue}
            isSavingInline={isSavingInline}
            inlineError={inlineError}
            justUpdatedId={justUpdatedId}
            onToggleAll={toggleSelectAllPage}
            onToggleOne={toggleOne}
            onSort={toggleSort}
            onStartEdit={(v) => {
              setEditingId(v.id);
              setEditValue(v.stock);
              setInlineError(null);
            }}
            onChangeEdit={setEditValue}
            onSaveEdit={saveInlineEdit}
            onCancelEdit={() => {
              setEditingId(null);
              setInlineError(null);
            }}
          />
        }
        mobileCards={
          <InventoryMobileCards
            variants={sortedVariants}
            selectedIds={selectedIds}
            lowStockThreshold={lowStockThreshold}
            editingId={editingId}
            editValue={editValue}
            isSavingInline={isSavingInline}
            inlineError={inlineError}
            justUpdatedId={justUpdatedId}
            onToggleOne={toggleOne}
            onStartEdit={(v) => {
              setEditingId(v.id);
              setEditValue(v.stock);
              setInlineError(null);
            }}
            onChangeEdit={setEditValue}
            onSaveEdit={saveInlineEdit}
            onCancelEdit={() => {
              setEditingId(null);
              setInlineError(null);
            }}
          />
        }
        pagination={
          totalPages > 1 ? (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="tabular text-muted-foreground">Page {page} of {totalPages}</span>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={buildHref({ page: page - 1 })}>
                      <ChevronLeft size={14} aria-hidden="true" />
                      <span>Prev</span>
                    </Link>
                  </Button>
                )}
                {page < totalPages && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={buildHref({ page: page + 1 })}>
                      <span>Next</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ) : undefined
        }
      />

      <InventoryBulkDialogs
        bulkDialogMode={bulkDialogMode}
        bulkQtyInput={bulkQtyInput}
        bulkReasonInput={bulkReasonInput}
        bulkValidationError={bulkValidationError}
        onChangeQty={setBulkQtyInput}
        onChangeReason={setBulkReasonInput}
        onClosePrompt={() => setBulkDialogMode(null)}
        onPrepare={prepareBulkAction}
        confirmDialog={confirmDialog}
        isBulkExecuting={isBulkExecuting}
        onCloseConfirm={() => setConfirmDialog(null)}
        onExecute={executeBulk}
        bulkResult={bulkResult}
        onCloseResult={() => setBulkResult(null)}
      />
    </div>
  );
}
