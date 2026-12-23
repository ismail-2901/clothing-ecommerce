import Image from "next/image";
import Link from "next/link";
import { CreditCard, Mail, MapPin, Phone, ShieldAlert, User } from "lucide-react";
import {
  OrderStatusBadge,
  PaymentMethodBadge
} from "@/components/admin/orders/order-status-badge";
import { formatMoney } from "@/lib/utils/money";
import { ORDER_STATUS_LABELS, orderTimeline, type OrderStatus } from "@/features/orders/state-machine";
import { cn } from "@/lib/utils/cn";

export type DetailOrderItem = {
  id: string;
  name: string;
  color?: string | null;
  size?: string | null;
  sku?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl?: string | null;
};

export type DetailHistoryEntry = {
  id: string;
  status: string;
  note?: string | null;
  createdAt: Date | string;
};

export function OrderFulfillmentStepper({ status }: { status: OrderStatus }) {
  const idx = orderTimeline.indexOf(status);
  const isException = idx === -1;

  return (
    <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Fulfillment Progress
        </p>
        <OrderStatusBadge status={status} />
      </div>

      {isException ? (
        <p className="rounded-[var(--radius-sm)] border border-warning/25 bg-warning/10 px-3.5 py-2.5 text-sm text-warning">
          This order exited the standard linear pipeline ({ORDER_STATUS_LABELS[status] ?? status}).
          Review the status history below for details.
        </p>
      ) : (
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {orderTimeline.map((step, i) => {
            const done = i <= idx;
            const current = i === idx;
            return (
              <li
                key={step}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "flex flex-col gap-1 rounded-[var(--radius-sm)] border px-3 py-2.5 text-xs transition-colors",
                  current
                    ? "border-accent bg-accent/10 text-foreground"
                    : done
                      ? "border-success/25 bg-success/10 text-success"
                      : "border-border bg-muted/40 text-muted-foreground"
                )}
              >
                <span className="tabular font-mono text-[10px] font-semibold opacity-80">
                  0{i + 1}
                </span>
                <span className="font-semibold leading-tight">
                  {ORDER_STATUS_LABELS[step]}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export function OrderItemsCard({
  items,
  subtotal,
  discountTotal,
  shippingTotal,
  grandTotal
}: {
  items: DetailOrderItem[];
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
}) {
  return (
    <section className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
      <div className="border-b border-border px-5 py-3.5">
        <h2 className="text-sm font-semibold text-foreground">
          Items ({items.reduce((sum, item) => sum + item.quantity, 0)})
        </h2>
      </div>
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-4 px-5 py-4">
            <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-border bg-muted">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="56px"
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-sm font-medium text-foreground">{item.name}</p>
              <p className="text-xs text-muted-foreground">
                {[item.color, item.size].filter(Boolean).join(" · ") || "Standard variant"}
              </p>
              {item.sku && (
                <p className="tabular font-mono text-[11px] text-muted-foreground">
                  SKU: {item.sku}
                </p>
              )}
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular text-sm font-semibold text-foreground">
                {formatMoney(item.lineTotal)}
              </p>
              <p className="tabular text-xs text-muted-foreground">
                {item.quantity} × {formatMoney(item.unitPrice)}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 border-t border-border bg-muted/35 px-5 py-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="tabular font-medium text-foreground">{formatMoney(subtotal)}</dd>
        </div>
        {discountTotal > 0 && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="tabular font-medium text-success">-{formatMoney(discountTotal)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Shipping</dt>
          <dd className="tabular font-medium text-foreground">
            {shippingTotal === 0 ? "Free" : formatMoney(shippingTotal)}
          </dd>
        </div>
        <div className="flex justify-between border-t border-border pt-2.5 text-base font-semibold">
          <dt className="text-foreground">Grand Total</dt>
          <dd className="tabular text-foreground">{formatMoney(grandTotal)}</dd>
        </div>
      </dl>
    </section>
  );
}

export function OrderSidebarCards({
  customerId,
  customerName,
  customerEmail,
  customerPhone,
  deliveryAddress,
  paymentProvider,
  paymentStatus,
  paymentRef,
  riskScore,
  riskLevel,
  riskSignals
}: {
  customerId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  deliveryAddress: Record<string, string> | null;
  paymentProvider: string;
  paymentStatus: string;
  paymentRef?: string | null;
  riskScore?: number | null;
  riskLevel?: string | null;
  riskSignals?: Array<{ id: string; label: string; weight: number }>;
}) {
  const addressText = [
    deliveryAddress?.line1,
    deliveryAddress?.line2,
    deliveryAddress?.area,
    deliveryAddress?.city,
    deliveryAddress?.postalCode
  ]
    .filter(Boolean)
    .join(", ");

  const riskTone =
    (riskScore ?? 0) >= 80
      ? "border-danger/25 bg-danger/10 text-danger"
      : (riskScore ?? 0) >= 40
        ? "border-warning/25 bg-warning/10 text-warning"
        : "border-success/25 bg-success/10 text-success";

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <User size={14} aria-hidden="true" />
            <span>Customer</span>
          </h2>
          {customerId && (
            <Link
              href={`/admin/customers/${customerId}`}
              className="text-xs font-semibold text-accent underline underline-offset-4 hover:opacity-80"
            >
              Profile
            </Link>
          )}
        </div>
        <p className="font-semibold text-foreground">{customerName}</p>
        <p className="flex items-center gap-2 text-xs text-muted-foreground break-all">
          <Mail size={13} aria-hidden="true" className="shrink-0" />
          <span>{customerEmail}</span>
        </p>
        {customerPhone && (
          <p className="tabular flex items-center gap-2 text-xs text-muted-foreground">
            <Phone size={13} aria-hidden="true" className="shrink-0" />
            <span>{customerPhone}</span>
          </p>
        )}
      </section>

      <section className="space-y-2.5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <MapPin size={14} aria-hidden="true" />
          <span>Shipping Address</span>
        </h2>
        <p className="leading-relaxed text-foreground">
          {addressText || "No shipping address recorded."}
        </p>
        {deliveryAddress?.notes && (
          <p className="rounded-[var(--radius-sm)] border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            Note: {deliveryAddress.notes}
          </p>
        )}
      </section>

      <section className="space-y-2.5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <CreditCard size={14} aria-hidden="true" />
          <span>Payment</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <PaymentMethodBadge method={paymentProvider} status={paymentStatus} />
          <span className="text-xs font-medium text-muted-foreground">{paymentStatus}</span>
        </div>
        {paymentRef && (
          <p className="tabular font-mono text-xs text-muted-foreground break-all">
            Ref: {paymentRef}
          </p>
        )}
      </section>

      {riskScore !== undefined && riskScore !== null && (
        <section className="space-y-2.5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <ShieldAlert size={14} aria-hidden="true" />
            <span>Risk Assessment</span>
          </h2>
          <div className="flex items-center justify-between gap-2">
            <span className={cn("tabular rounded-full border px-2.5 py-0.5 text-xs font-semibold", riskTone)}>
              Score {riskScore}/100
            </span>
            {riskLevel && (
              <span className="text-xs font-semibold uppercase text-muted-foreground">
                {riskLevel}
              </span>
            )}
          </div>
          {riskSignals && riskSignals.length > 0 && (
            <ul className="space-y-1 text-xs text-muted-foreground">
              {riskSignals.map((sig) => (
                <li key={sig.id} className="flex justify-between gap-2">
                  <span>• {sig.label}</span>
                  <span className="tabular font-mono font-medium text-foreground">
                    +{sig.weight}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

export function OrderHistoryCard({ history }: { history: DetailHistoryEntry[] }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Status History
      </h2>
      {history.length === 0 ? (
        <p className="text-xs text-muted-foreground">No status transitions recorded yet.</p>
      ) : (
        <ol className="space-y-3 border-l border-border pl-4">
          {history.map((entry) => (
            <li key={entry.id} className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={entry.status} />
                <span className="tabular text-[11px] text-muted-foreground">
                  {new Date(entry.createdAt).toLocaleString("en-BD", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Dhaka"
                  })}
                </span>
              </div>
              {entry.note && (
                <p className="text-xs text-muted-foreground">{entry.note}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
