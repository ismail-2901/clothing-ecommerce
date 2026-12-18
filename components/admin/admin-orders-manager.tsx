"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import {
  AdminOrderDocuments,
  type PrintableOrder
} from "@/components/admin/admin-order-documents";
import {
  OrdersBulkBar,
  OrdersBulkDialogs,
  type BulkActionConfirmation,
  type BulkExecutionResult
} from "@/components/admin/orders/orders-bulk-bar";
import {
  OrdersDesktopTable,
  OrdersMobileCards
} from "@/components/admin/orders/orders-table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import {
  canTransitionOrderStatus,
  type OrderStatus
} from "@/features/orders/state-machine";
import { cn } from "@/lib/utils/cn";

export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  customer: string;
  email: string;
  phone?: string | null;
  itemsCount: number;
  firstItem: string;
  total: number;
  grandTotal: number;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  date: string;
  time: string;
  rawDate: string;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  deliveryAddress?: Record<string, unknown> | null;
  customerSnapshot?: Record<string, unknown> | null;
  items: Array<{
    id: string;
    name: string;
    color?: string | null;
    size?: string | null;
    sku?: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    productSnapshot?: Record<string, unknown> | null;
  }>;
  payments: Array<{
    provider?: string | null;
    status?: string | null;
    providerPaymentId?: string | null;
  }>;
};

export type StatusCounts = {
  ALL: number;
  PENDING: number;
  CONFIRMED: number;
  PROCESSING: number;
  PACKED: number;
  SHIPPED: number;
  OUT_FOR_DELIVERY: number;
  DELIVERED: number;
  CANCELLED: number;
  RETURNS: number;
};

export function AdminOrdersManager({
  orders,
  counts,
  currentStatus,
  searchQuery
}: {
  orders: AdminOrderRow[];
  counts: StatusCounts;
  currentStatus?: string;
  searchQuery?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [, startTransition] = useTransition();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDialog, setConfirmDialog] = useState<BulkActionConfirmation | null>(null);
  const [bulkNote, setBulkNote] = useState("");
  const [isExecuting, setIsExecuting] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkExecutionResult | null>(null);
  const [activePrintOrder, setActivePrintOrder] = useState<PrintableOrder | null>(null);

  const filterTabs = [
    { label: "All", value: "", count: counts.ALL },
    { label: "Pending", value: "PENDING", count: counts.PENDING },
    { label: "Confirmed", value: "CONFIRMED", count: counts.CONFIRMED },
    { label: "Processing", value: "PROCESSING", count: counts.PROCESSING },
    { label: "Packed", value: "PACKED", count: counts.PACKED },
    { label: "Shipped", value: "SHIPPED", count: counts.SHIPPED },
    { label: "Out for Delivery", value: "OUT_FOR_DELIVERY", count: counts.OUT_FOR_DELIVERY },
    { label: "Delivered", value: "DELIVERED", count: counts.DELIVERED },
    { label: "Cancelled", value: "CANCELLED", count: counts.CANCELLED },
    { label: "Returns", value: "RETURNED", count: counts.RETURNS }
  ];

  const allSelected = orders.length > 0 && selectedIds.size === orders.length;
  const selectedOrders = useMemo(
    () => orders.filter((o) => selectedIds.has(o.id)),
    [orders, selectedIds]
  );

  function toggleSelectAll() {
    setSelectedIds(allSelected ? new Set() : new Set(orders.map((o) => o.id)));
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function promptBulkAction(targetStatus: OrderStatus, label: string) {
    const eligible: AdminOrderRow[] = [];
    const ineligible: Array<{ order: AdminOrderRow; reason: string }> = [];

    for (const order of selectedOrders) {
      if (order.status === targetStatus) {
        ineligible.push({ order, reason: `Already ${targetStatus}` });
      } else if (!canTransitionOrderStatus(order.status, targetStatus)) {
        ineligible.push({ order, reason: `${order.status} → ${targetStatus} invalid` });
      } else {
        eligible.push(order);
      }
    }

    setBulkNote("");
    setConfirmDialog({ targetStatus, label, eligible, ineligible });
  }

  async function handleExecuteBulk() {
    if (!confirmDialog || confirmDialog.eligible.length === 0) return;
    setIsExecuting(true);
    try {
      const res = await fetch("/api/admin/orders/bulk-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderIds: confirmDialog.eligible.map((o) => o.id),
          newStatus: confirmDialog.targetStatus,
          note: bulkNote.trim() || undefined
        })
      });
      const data = (await res.json().catch(() => null)) as
        | (BulkExecutionResult & { error?: string })
        | null;
      if (!res.ok || !data) {
        throw new Error(data?.error || "Bulk status update failed.");
      }

      setBulkResult(data);
      setConfirmDialog(null);
      setSelectedIds(new Set());
      toast({
        title: "Bulk update complete",
        description: `${data.succeeded} succeeded · ${data.failed} failed`,
        tone: data.failed > 0 ? "danger" : "success"
      });
      startTransition(() => router.refresh());
    } catch (err) {
      toast({
        title: "Bulk update failed",
        description: err instanceof Error ? err.message : "Unable to update orders.",
        tone: "danger"
      });
    } finally {
      setIsExecuting(false);
    }
  }

  const toolbar = (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      {filterTabs.map((tab) => {
        const active = (currentStatus?.toUpperCase() || "") === tab.value;
        const params = new URLSearchParams();
        if (searchQuery) params.set("q", searchQuery);
        if (tab.value) params.set("status", tab.value);
        const href = `/admin/orders${params.toString() ? `?${params.toString()}` : ""}`;

        return (
          <Link
            key={tab.label}
            href={href}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
              active
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "tabular rounded-full px-1.5 py-0.5 text-[10px]",
                active ? "bg-background/20 text-background" : "bg-muted text-foreground"
              )}
            >
              {tab.count}
            </span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <>
      <AdminDataTable
        toolbar={toolbar}
        bulkBar={
          selectedIds.size > 0 ? (
            <OrdersBulkBar
              selectedCount={selectedIds.size}
              onClear={() => setSelectedIds(new Set())}
              onPromptStatus={promptBulkAction}
            />
          ) : undefined
        }
        isEmpty={orders.length === 0}
        empty={
          <EmptyState
            icon={ShoppingBag}
            title="No orders found"
            description="No customer orders match your current search or status filter."
            action={
              <Button asChild variant="primary" size="md">
                <Link href="/admin/orders">Clear filters</Link>
              </Button>
            }
          />
        }
        desktopTable={
          <OrdersDesktopTable
            orders={orders}
            selectedIds={selectedIds}
            allSelected={allSelected}
            onToggleAll={toggleSelectAll}
            onToggleOne={toggleSelectOne}
            onPrint={setActivePrintOrder}
          />
        }
        mobileCards={
          <OrdersMobileCards
            orders={orders}
            selectedIds={selectedIds}
            onToggleOne={toggleSelectOne}
            onPrint={setActivePrintOrder}
          />
        }
      />

      <OrdersBulkDialogs
        confirmDialog={confirmDialog}
        bulkNote={bulkNote}
        onChangeNote={setBulkNote}
        isExecuting={isExecuting}
        onCloseConfirm={() => setConfirmDialog(null)}
        onExecute={handleExecuteBulk}
        bulkResult={bulkResult}
        onCloseResult={() => setBulkResult(null)}
      />

      {activePrintOrder && (
        <AdminOrderDocuments
          order={activePrintOrder}
          onClose={() => setActivePrintOrder(null)}
        />
      )}
    </>
  );
}
