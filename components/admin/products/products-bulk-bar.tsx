"use client";

import type { ProductStatus } from "@prisma/client";
import { Archive, FileEdit, Globe, X } from "lucide-react";
import type { BulkProductStatusResult } from "@/app/api/admin/products/bulk-status/route";
import type { AdminProductRow } from "@/components/admin/admin-products-manager";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export type BulkProductConfirmState = {
  targetStatus: ProductStatus;
  label: string;
  eligible: AdminProductRow[];
  ineligible: Array<{ product: AdminProductRow; reason: string }>;
};

export type BulkProductExecutionState = {
  total: number;
  succeeded: number;
  failed: number;
  results: BulkProductStatusResult[];
};

export function ProductsBulkBar({
  selectedCount,
  onClear,
  onInitiate
}: {
  selectedCount: number;
  onClear: () => void;
  onInitiate: (status: ProductStatus, label: string) => void;
}) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="tabular inline-flex items-center rounded-full bg-foreground px-2.5 py-1 text-xs font-semibold text-background">
          {selectedCount} selected
        </span>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
        >
          <X size={14} aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="primary" size="sm" onClick={() => onInitiate("PUBLISHED", "Publish")}>
          <Globe size={14} aria-hidden="true" />
          <span>Publish</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => onInitiate("DRAFT", "Move to Draft")}>
          <FileEdit size={14} aria-hidden="true" />
          <span>Draft</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => onInitiate("ARCHIVED", "Archive")}>
          <Archive size={14} aria-hidden="true" />
          <span>Archive</span>
        </Button>
      </div>
    </div>
  );
}

export function ProductsBulkDialogs({
  confirmDialog,
  bulkNote,
  onChangeNote,
  isExecuting,
  onCloseConfirm,
  onExecute,
  bulkResult,
  onCloseResult
}: {
  confirmDialog: BulkProductConfirmState | null;
  bulkNote: string;
  onChangeNote: (val: string) => void;
  isExecuting: boolean;
  onCloseConfirm: () => void;
  onExecute: () => void;
  bulkResult: BulkProductExecutionState | null;
  onCloseResult: () => void;
}) {
  return (
    <>
      <Dialog
        open={confirmDialog !== null}
        onOpenChange={(next) => {
          if (!next && !isExecuting) onCloseConfirm();
        }}
        title={confirmDialog ? `Bulk ${confirmDialog.label}` : "Confirm update"}
        description={
          confirmDialog
            ? `${confirmDialog.eligible.length} eligible · ${confirmDialog.ineligible.length} already in target status.`
            : undefined
        }
        footer={
          confirmDialog && (
            <>
              <Button type="button" variant="outline" size="md" disabled={isExecuting} onClick={onCloseConfirm}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                loading={isExecuting}
                disabled={confirmDialog.eligible.length === 0}
                onClick={onExecute}
              >
                Update {confirmDialog.eligible.length} products
              </Button>
            </>
          )
        }
      >
        {confirmDialog && (
          <div className="space-y-4">
            {confirmDialog.ineligible.length > 0 && (
              <p className="rounded-[var(--radius-sm)] border border-warning/25 bg-warning/10 px-3 py-2 text-xs text-warning">
                {confirmDialog.ineligible.length} product(s) skipped because they are already{" "}
                {confirmDialog.targetStatus.toLowerCase()}.
              </p>
            )}
            <div className="space-y-1.5">
              <label htmlFor="bulk-product-note" className="block text-sm font-medium text-foreground">
                Audit note (optional)
              </label>
              <input
                id="bulk-product-note"
                type="text"
                value={bulkNote}
                onChange={(e) => onChangeNote(e.target.value)}
                placeholder="e.g. Seasonal catalog launch"
                className="h-12 w-full rounded-md border border-border-strong bg-surface px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={bulkResult !== null}
        onOpenChange={(next) => {
          if (!next) onCloseResult();
        }}
        title="Bulk status summary"
        description={
          bulkResult
            ? `${bulkResult.succeeded} succeeded · ${bulkResult.failed} failed out of ${bulkResult.total}.`
            : undefined
        }
        footer={
          <Button type="button" variant="primary" size="md" onClick={onCloseResult}>
            Done
          </Button>
        }
      >
        {bulkResult && (
          <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-[var(--radius-sm)] border border-border text-xs">
            {bulkResult.results.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="truncate font-medium text-foreground">{r.name || r.id}</span>
                <span className={r.success ? "font-semibold text-success" : "font-semibold text-danger"}>
                  {r.success ? r.newStatus : r.error || "Failed"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  );
}
