"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { OrderStatusBadge } from "@/components/admin/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  getAllowedOrderTransitions,
  ORDER_STATUS_LABELS,
  type OrderStatus
} from "@/features/orders/state-machine";

const ACTION_LABELS: Record<OrderStatus, string> = {
  PENDING: "Set Pending",
  CONFIRMED: "Confirm Order",
  PROCESSING: "Send to Processing",
  PACKED: "Mark as Packed",
  SHIPPED: "Dispatch & Ship",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Confirm Delivered",
  CANCELLED: "Cancel Order",
  RETURN_REQUESTED: "Request Return",
  RETURNED: "Confirm Returned",
  REFUNDED: "Process Refund",
  FAILED_DELIVERY: "Mark Delivery Failed"
};

const SUGGESTED_NOTES: Partial<Record<OrderStatus, string[]>> = {
  CONFIRMED: ["Customer verified via phone call", "Payment confirmed", "Address verified"],
  PROCESSING: ["Items picked from warehouse", "Tailoring / sizing check complete"],
  PACKED: ["Packed in Elaris branded parcel", "Ready for courier handover"],
  SHIPPED: ["Handed over to courier rider", "Consignment manifest generated"],
  OUT_FOR_DELIVERY: ["Rider assigned for delivery", "Customer notified by SMS"],
  DELIVERED: ["Cash collected & parcel delivered", "Signed proof of delivery"],
  CANCELLED: ["Customer requested cancellation", "Unreachable after 3 attempts", "Duplicate order"],
  FAILED_DELIVERY: ["Phone unreachable", "Address incomplete", "Parcel refused at door"],
  RETURN_REQUESTED: ["Size exchange requested", "Damaged in transit claim"],
  RETURNED: ["Parcel received at Dhaka warehouse", "Inspected and restocked"],
  REFUNDED: ["Payment refunded to source account", "Store credit issued"]
};

const DESTRUCTIVE_TARGETS = new Set<OrderStatus>([
  "CANCELLED",
  "REFUNDED",
  "FAILED_DELIVERY"
]);

export function AdminOrderStatusUpdater({
  orderId,
  currentStatus
}: {
  orderId: string;
  currentStatus: OrderStatus;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<OrderStatus | null>(null);

  const transitions = getAllowedOrderTransitions(currentStatus);

  async function executeTransition(newStatus: OrderStatus) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newStatus,
          note: note.trim() || undefined
        })
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        const msg = data?.error ?? "Failed to update order status.";
        setError(msg);
        toast({ title: "Status update failed", description: msg, tone: "danger" });
        return;
      }

      setNote("");
      setShowNoteInput(false);
      setConfirmTarget(null);
      toast({
        title: "Order status updated",
        description: `Moved to ${ORDER_STATUS_LABELS[newStatus]}.`,
        tone: "success"
      });
      router.refresh();
    } catch {
      const msg = "Network error while updating order status.";
      setError(msg);
      toast({ title: "Network error", description: msg, tone: "danger" });
    } finally {
      setLoading(false);
    }
  }

  function handleActionClick(target: OrderStatus) {
    if (DESTRUCTIVE_TARGETS.has(target)) {
      setConfirmTarget(target);
      setShowNoteInput(true);
    } else {
      void executeTransition(target);
    }
  }

  if (transitions.length === 0) {
    return (
      <section className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Fulfillment Status
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={currentStatus} />
          <span className="text-xs text-muted-foreground">
            Terminal state — no further transitions allowed.
          </span>
        </div>
      </section>
    );
  }

  const primaryAction = transitions.find((st) => !DESTRUCTIVE_TARGETS.has(st));
  const secondaryActions = transitions.filter((st) => st !== primaryAction);
  const suggestionKey = confirmTarget ?? primaryAction;
  const suggestions = suggestionKey ? SUGGESTED_NOTES[suggestionKey] ?? [] : [];

  return (
    <section className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Update Fulfillment
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Current:</span>
            <OrderStatusBadge status={currentStatus} />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowNoteInput((prev) => !prev)}
          className="inline-flex min-h-[44px] items-center rounded-full px-3 text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
        >
          {showNoteInput ? "Hide note" : "Add note"}
        </button>
      </div>

      {showNoteInput && (
        <div className="space-y-2.5 rounded-[var(--radius-md)] border border-border bg-muted/50 p-3.5">
          <label htmlFor={`order-note-${orderId}`} className="block text-xs font-medium text-foreground">
            Operational Note / Courier Tracking
          </label>
          <input
            id={`order-note-${orderId}`}
            type="text"
            placeholder="e.g. Dispatched via Steadfast ID #8921"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="h-11 w-full rounded-md border border-border-strong bg-surface px-3.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => setNote(sug)}
                  className="inline-flex min-h-[36px] items-center rounded-full border border-border bg-surface px-3 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground cursor-pointer"
                >
                  + {sug}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-danger/25 bg-danger/10 px-3 py-2.5 text-xs text-danger"
        >
          <AlertTriangle size={15} aria-hidden="true" className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {primaryAction && (
          <Button
            type="button"
            variant="primary"
            size="md"
            loading={loading}
            onClick={() => handleActionClick(primaryAction)}
          >
            <span>{ACTION_LABELS[primaryAction]}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Button>
        )}

        {secondaryActions.map((st) => (
          <Button
            key={st}
            type="button"
            variant={DESTRUCTIVE_TARGETS.has(st) ? "outline" : "secondary"}
            size="md"
            disabled={loading}
            onClick={() => handleActionClick(st)}
            className={
              DESTRUCTIVE_TARGETS.has(st)
                ? "border-danger/35 text-danger hover:bg-danger/10"
                : undefined
            }
          >
            <span>{ACTION_LABELS[st]}</span>
          </Button>
        ))}
      </div>

      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(next) => {
          if (!next && !loading) setConfirmTarget(null);
        }}
        title={confirmTarget ? `Confirm ${ACTION_LABELS[confirmTarget]}` : "Confirm action"}
        description={
          confirmTarget
            ? `Transition this order to ${ORDER_STATUS_LABELS[confirmTarget]}? Fulfillment logs and stock reservations will update immediately.`
            : undefined
        }
        footer={
          confirmTarget && (
            <>
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={loading}
                onClick={() => setConfirmTarget(null)}
              >
                Go Back
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                loading={loading}
                onClick={() => executeTransition(confirmTarget)}
              >
                <span>Proceed</span>
              </Button>
            </>
          )
        }
      >
        <div className="space-y-2">
          <label htmlFor={`confirm-note-${orderId}`} className="block text-sm font-medium text-foreground">
            Reason / Operational Note
          </label>
          <input
            id={`confirm-note-${orderId}`}
            type="text"
            placeholder="e.g. Customer cancelled via phone"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="h-12 w-full rounded-md border border-border-strong bg-surface px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </Dialog>
    </section>
  );
}
