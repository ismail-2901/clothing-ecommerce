"use client";

import { Check, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/features/orders/state-machine";
import type { AdminOrderRow } from "@/components/admin/admin-orders-manager";

export type BulkActionConfirmation = {
  targetStatus: OrderStatus;
  label: string;
  eligible: AdminOrderRow[];
  ineligible: Array<{ order: AdminOrderRow; reason: string }>;
};

export type BulkExecutionResult = {
  total: number;
  succeeded: number;
  failed: number;
  results: Array<{
    id: string;
    orderNumber: string;
    success: boolean;
    error?: string;
    previousStatus?: OrderStatus;
    newStatus?: OrderStatus;
  }>;
};

export function OrdersBulkBar({
  selectedCount,
  onClear,
  onPromptStatus
}: {
  selectedCount: number;
  onClear: () => void;
  onPromptStatus: (targetStatus: OrderStatus, label: string) => void;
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
          className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
        >
          <X size={14} aria-hidden="true" />
          <span>Clear</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => onPromptStatus("CONFIRMED", "Confirm")}>
          <Check size={14} aria-hidden="true" />
          <span>Confirm</span>
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => onPromptStatus("PACKED", "Mark Packed")}>
          <span>Mark Packed</span>
        </Button>
        <Button type="button" variant="primary" size="sm" onClick={() => onPromptStatus("SHIPPED", "Ship")}>
          <Truck size={14} aria-hidden="true" />
          <span>Ship</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPromptStatus("CANCELLED", "Cancel")}
          className="border-danger/35 text-danger hover:bg-danger/10"
        >
          <span>Cancel</span>
        </Button>
      </div>
    </div>
  );
}

export function OrdersBulkDialogs({
  confirmDialog,
  bulkNote,
  onChangeNote,
  isExecuting,
  onCloseConfirm,
  onExecute,
  bulkResult,
  onCloseResult
}: {
  confirmDialog: BulkActionConfirmation | null;
  bulkNote: string;
  onChangeNote: (next: string) => void;
  isExecuting: boolean;
  onCloseConfirm: () => void;
  onExecute: () => void;
  bulkResult: BulkExecutionResult | null;
  onCloseResult: () => void;
}) {
  return (
    <>
      <Dialog
        open={confirmDialog !== null}
        onOpenChange={(next) => {
          if (!next && !isExecuting) onCloseConfirm();
        }}
        title={confirmDialog ? `Bulk ${confirmDialog.label}` : "Confirm bulk action"}
        description={
          confirmDialog
            ? `${confirmDialog.eligible.length} eligible · ${confirmDialog.ineligible.length} skipped by state machine.`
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
                variant={confirmDialog.targetStatus === "CANCELLED" ? "danger" : "primary"}
                size="md"
                loading={isExecuting}
                disabled={confirmDialog.eligible.length === 0}
                onClick={onExecute}
              >
                <span>
                  Update {confirmDialog.eligible.length}{" "}
                  {confirmDialog.eligible.length === 1 ? "order" : "orders"}
                </span>
              </Button>
            </>
          )
        }
      >
        {confirmDialog && (
          <div className="space-y-4 text-sm">
            {confirmDialog.eligible.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-success">
                  Eligible ({confirmDialog.eligible.length})
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {confirmDialog.eligible.map((o) => (
                    <span
                      key={o.id}
                      className="tabular rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 font-mono text-xs text-success"
                    >
                      #{o.orderNumber}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {confirmDialog.ineligible.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-warning">
                  Skipped ({confirmDialog.ineligible.length})
                </p>
                <ul className="max-h-32 space-y-1 overflow-y-auto rounded-[var(--radius-sm)] border border-border bg-muted/50 p-2.5 text-xs text-muted-foreground">
                  {confirmDialog.ineligible.map(({ order, reason }) => (
                    <li key={order.id} className="flex justify-between gap-2">
                      <span className="tabular font-mono font-medium text-foreground">
                        #{order.orderNumber}
                      </span>
                      <span className="truncate">{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="bulk-order-note" className="block text-sm font-medium text-foreground">
                Note (optional)
              </label>
              <input
                id="bulk-order-note"
                type="text"
                value={bulkNote}
                onChange={(e) => onChangeNote(e.target.value)}
                placeholder={`Transition to ${ORDER_STATUS_LABELS[confirmDialog.targetStatus]}`}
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
        title="Bulk update summary"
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
                <span className="tabular font-mono font-semibold text-foreground">
                  #{r.orderNumber}
                </span>
                <span className={r.success ? "text-success font-medium" : "text-danger font-medium"}>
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
