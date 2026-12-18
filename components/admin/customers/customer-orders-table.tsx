import Link from "next/link";
import { OrderStatusBadge, PaymentMethodBadge } from "@/components/admin/orders/order-status-badge";
import { formatMoney } from "@/lib/utils/money";

export type CustomerOrderRow = {
  id: string;
  orderNumber: string;
  createdAt: Date | string;
  status: string;
  grandTotal: number;
  itemsCount: number;
  paymentProvider: string;
  paymentStatus: string;
};

export function CustomerOrdersTable({ orders }: { orders: CustomerOrderRow[] }) {
  if (orders.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
        No orders recorded for this customer.
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="text-sm font-semibold text-foreground">
          Order History ({orders.length})
        </h2>
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-muted/40">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="tabular font-mono font-semibold text-foreground hover:text-accent hover:underline"
                  >
                    #{o.orderNumber}
                  </Link>
                </td>
                <td className="tabular px-4 py-3 text-xs text-muted-foreground">
                  {new Date(o.createdAt).toLocaleDateString("en-BD", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "Asia/Dhaka"
                  })}
                </td>
                <td className="tabular px-4 py-3 text-xs text-foreground">{o.itemsCount}</td>
                <td className="px-4 py-3">
                  <PaymentMethodBadge method={o.paymentProvider} status={o.paymentStatus} />
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="tabular px-4 py-3 text-right font-semibold text-foreground">
                  {formatMoney(o.grandTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-border md:hidden">
        {orders.map((o) => (
          <Link
            key={o.id}
            href={`/admin/orders/${o.id}`}
            className="flex items-center justify-between gap-3 p-4 hover:bg-muted/40"
          >
            <div className="space-y-1">
              <p className="tabular font-mono text-sm font-semibold text-foreground">
                #{o.orderNumber}
              </p>
              <OrderStatusBadge status={o.status} />
            </div>
            <p className="tabular text-sm font-semibold text-foreground">
              {formatMoney(o.grandTotal)}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
