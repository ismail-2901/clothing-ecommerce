"use client";

import Link from "next/link";
import { Eye, Printer } from "lucide-react";
import {
  OrderStatusBadge,
  PaymentMethodBadge
} from "@/components/admin/orders/order-status-badge";
import { IconButton } from "@/components/ui/icon-button";
import { formatMoney } from "@/lib/utils/money";
import type { AdminOrderRow } from "@/components/admin/admin-orders-manager";
import type { PrintableOrder } from "@/components/admin/admin-order-documents";

function toPrintable(order: AdminOrderRow): PrintableOrder {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.rawDate,
    status: order.status,
    paymentStatus: order.paymentStatus,
    subtotal: order.subtotal,
    discountTotal: order.discountTotal,
    shippingTotal: order.shippingTotal,
    grandTotal: order.grandTotal,
    user: { name: order.customer, email: order.email, phone: order.phone },
    customerSnapshot: order.customerSnapshot,
    deliveryAddress: order.deliveryAddress as PrintableOrder["deliveryAddress"],
    items: order.items,
    payments: order.payments
  };
}

export function OrdersDesktopTable({
  orders,
  selectedIds,
  allSelected,
  onToggleAll,
  onToggleOne,
  onPrint
}: {
  orders: AdminOrderRow[];
  selectedIds: Set<string>;
  allSelected: boolean;
  onToggleAll: () => void;
  onToggleOne: (id: string) => void;
  onPrint: (order: PrintableOrder) => void;
}) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        <tr>
          <th className="w-12 px-4 py-3">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={onToggleAll}
              aria-label="Select all orders"
              className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
            />
          </th>
          <th className="px-4 py-3">Order</th>
          <th className="px-4 py-3">Customer</th>
          <th className="px-4 py-3">Items</th>
          <th className="px-4 py-3">Payment</th>
          <th className="px-4 py-3">Status</th>
          <th className="px-4 py-3 text-right">Total</th>
          <th className="px-4 py-3 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {orders.map((order) => {
          const checked = selectedIds.has(order.id);
          return (
            <tr
              key={order.id}
              className={
                checked
                  ? "bg-accent/6 transition-colors"
                  : "transition-colors hover:bg-muted/40"
              }
            >
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleOne(order.id)}
                  aria-label={`Select order #${order.orderNumber}`}
                  className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
                />
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="tabular font-mono text-sm font-semibold text-foreground hover:text-accent hover:underline"
                >
                  #{order.orderNumber}
                </Link>
                <p className="tabular text-xs text-muted-foreground">
                  {order.date} · {order.time}
                </p>
              </td>
              <td className="px-4 py-3">
                <p className="font-medium text-foreground">{order.customer}</p>
                <p className="max-w-[200px] truncate text-xs text-muted-foreground">
                  {order.phone || order.email}
                </p>
              </td>
              <td className="px-4 py-3">
                <p className="max-w-[180px] truncate text-xs text-foreground">
                  {order.firstItem}
                </p>
                <p className="tabular text-xs text-muted-foreground">
                  {order.itemsCount} {order.itemsCount === 1 ? "piece" : "pieces"}
                </p>
              </td>
              <td className="px-4 py-3">
                <PaymentMethodBadge method={order.paymentMethod} status={order.paymentStatus} />
                <p className="mt-1 text-[11px] text-muted-foreground">{order.paymentStatus}</p>
              </td>
              <td className="px-4 py-3">
                <OrderStatusBadge status={order.status} />
              </td>
              <td className="tabular px-4 py-3 text-right font-semibold text-foreground">
                {formatMoney(order.total)}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <IconButton
                    label={`Print invoice for #${order.orderNumber}`}
                    variant="ghost"
                    onClick={() => onPrint(toPrintable(order))}
                  >
                    <Printer size={16} aria-hidden="true" />
                  </IconButton>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    aria-label={`View order #${order.orderNumber}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted"
                  >
                    <Eye size={16} aria-hidden="true" />
                  </Link>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function OrdersMobileCards({
  orders,
  selectedIds,
  onToggleOne,
  onPrint
}: {
  orders: AdminOrderRow[];
  selectedIds: Set<string>;
  onToggleOne: (id: string) => void;
  onPrint: (order: PrintableOrder) => void;
}) {
  return (
    <>
      {orders.map((order) => {
        const checked = selectedIds.has(order.id);
        return (
          <article
            key={order.id}
            className={checked ? "space-y-3 bg-accent/6 p-4" : "space-y-3 p-4"}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleOne(order.id)}
                  aria-label={`Select order #${order.orderNumber}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-border-strong accent-accent cursor-pointer"
                />
                <div className="min-w-0">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="tabular font-mono text-sm font-semibold text-foreground hover:underline"
                  >
                    #{order.orderNumber}
                  </Link>
                  <p className="truncate text-sm font-medium text-foreground">
                    {order.customer}
                  </p>
                  <p className="tabular text-xs text-muted-foreground">
                    {order.date} · {order.itemsCount} {order.itemsCount === 1 ? "pc" : "pcs"}
                  </p>
                </div>
              </div>
              <p className="tabular shrink-0 text-sm font-semibold text-foreground">
                {formatMoney(order.total)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <OrderStatusBadge status={order.status} />
                <PaymentMethodBadge method={order.paymentMethod} status={order.paymentStatus} />
              </div>
              <div className="flex items-center gap-1">
                <IconButton
                  label={`Print invoice for #${order.orderNumber}`}
                  variant="ghost"
                  onClick={() => onPrint(toPrintable(order))}
                >
                  <Printer size={16} aria-hidden="true" />
                </IconButton>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Details
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </>
  );
}
