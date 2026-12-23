"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type {
  BulkConfirmMode,
  BulkConfirmState,
  BulkExecutionState
} from "@/components/admin/inventory/inventory-types";

export function InventoryBulkDialogs({
  bulkDialogMode,
  bulkQtyInput,
  bulkReasonInput,
  bulkValidationError,
  onChangeQty,
  onChangeReason,
  onClosePrompt,
  onPrepare,
  confirmDialog,
  isBulkExecuting,
  onCloseConfirm,
  onExecute,
  bulkResult,
  onCloseResult
}: {
  bulkDialogMode: BulkConfirmMode | null;
  bulkQtyInput: number | "";
  bulkReasonInput: string;
  bulkValidationError: string | null;
  onChangeQty: (val: number | "") => void;
  onChangeReason: (val: string) => void;
  onClosePrompt: () => void;
  onPrepare: (mode: BulkConfirmMode) => void;
  confirmDialog: BulkConfirmState | null;
  isBulkExecuting: boolean;
  onCloseConfirm: () => void;
  onExecute: () => void;
  bulkResult: BulkExecutionState | null;
  onCloseResult: () => void;
}) {
  return (
    <>
      <Dialog
        open={bulkDialogMode !== null}
        onOpenChange={(next) => {
          if (!next) onClosePrompt();
        }}
        title={bulkDialogMode === "ADD" ? "Bulk Replenish (+Units)" : "Bulk Set Exact Stock"}
        description={
          bulkDialogMode === "ADD"
            ? "Add this integer delta to every selected SKU."
            : "Set every selected SKU to this exact on-hand quantity."
        }
        footer={
          bulkDialogMode && (
            <>
              <Button type="button" variant="outline" size="md" onClick={onClosePrompt}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => onPrepare(bulkDialogMode)}
              >
                Preview Changes
              </Button>
            </>
          )
        }
      >
        <div className="space-y-4">
          <Input
            id="bulk-inventory-qty"
            type="number"
            min={bulkDialogMode === "ADD" ? 1 : 0}
            label={bulkDialogMode === "ADD" ? "Units to add" : "Exact stock quantity"}
            value={bulkQtyInput}
            error={bulkValidationError ?? undefined}
            onChange={(e) =>
              onChangeQty(e.target.value === "" ? "" : parseInt(e.target.value, 10))
            }
          />
          <Input
            id="bulk-inventory-reason"
            label="Audit Reason (Optional)"
            placeholder="e.g. Dhaka restock shipment #402"
            value={bulkReasonInput}
            onChange={(e) => onChangeReason(e.target.value)}
          />
        </div>
      </Dialog>

      <Dialog
        open={confirmDialog !== null}
        onOpenChange={(next) => {
          if (!next && !isBulkExecuting) onCloseConfirm();
        }}
        title="Confirm Stock Adjustment"
        description={
          confirmDialog
            ? `${confirmDialog.eligible.length} eligible · ${confirmDialog.ineligible.length} skipped.`
            : undefined
        }
        footer={
          confirmDialog && (
            <>
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={isBulkExecuting}
                onClick={onCloseConfirm}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                loading={isBulkExecuting}
                disabled={confirmDialog.eligible.length === 0}
                onClick={onExecute}
              >
                Apply to {confirmDialog.eligible.length} SKUs
              </Button>
            </>
          )
        }
      >
        {confirmDialog && (
          <div className="space-y-4 text-xs">
            {confirmDialog.eligible.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold uppercase tracking-[0.12em] text-success">
                  Eligible ({confirmDialog.eligible.length})
                </p>
                <ul className="max-h-40 divide-y divide-border overflow-y-auto rounded-[var(--radius-sm)] border border-border">
                  {confirmDialog.eligible.map(({ variant, newStock }) => (
                    <li key={variant.id} className="flex items-center justify-between px-3 py-2">
                      <span className="tabular font-mono font-medium text-foreground">
                        {variant.sku}
                      </span>
                      <span className="tabular text-muted-foreground">
                        {variant.stock} →{" "}
                        <strong className="font-semibold text-success">{newStock}</strong>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {confirmDialog.ineligible.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold uppercase tracking-[0.12em] text-warning">
                  Skipped ({confirmDialog.ineligible.length})
                </p>
                <ul className="max-h-32 space-y-1 overflow-y-auto rounded-[var(--radius-sm)] border border-warning/25 bg-warning/10 p-2.5 text-warning">
                  {confirmDialog.ineligible.map(({ variant, reason }) => (
                    <li key={variant.id}>
                      <span className="font-mono font-semibold">{variant.sku}</span>: {reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        open={bulkResult !== null}
        onOpenChange={(next) => {
          if (!next) onCloseResult();
        }}
        title="Bulk Inventory Results"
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
              <li key={r.variantId} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="tabular font-mono font-medium text-foreground">{r.sku}</span>
                <span className={r.success ? "tabular font-semibold text-success" : "font-semibold text-danger"}>
                  {r.success ? `${r.previousStock} → ${r.newStock}` : r.error || "Failed"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </>
  );
}
