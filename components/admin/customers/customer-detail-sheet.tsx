"use client";

import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone, ShieldAlert, ShieldCheck } from "lucide-react";
import type { CustomerCRMItem } from "@/components/admin/admin-customers-manager";
import { OrderStatusBadge } from "@/components/admin/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export function CustomerSegmentBadge({ segment }: { segment: CustomerCRMItem["segment"] }) {
  const map: Record<CustomerCRMItem["segment"], { label: string; cls: string }> = {
    HIGH_VALUE: { label: "High Value", cls: "border-accent/30 bg-accent/12 text-accent" },
    REPEAT: { label: "Repeat", cls: "border-success/25 bg-success/12 text-success" },
    ACTIVE: { label: "Active", cls: "border-success/25 bg-success/12 text-success" },
    CANCEL_HEAVY: { label: "Cancel Heavy", cls: "border-danger/25 bg-danger/10 text-danger" },
    RETURN_HEAVY: { label: "Return Heavy", cls: "border-warning/25 bg-warning/10 text-warning" },
    NEW: { label: "New", cls: "border-border bg-muted text-muted-foreground" }
  };
  const cfg = map[segment];
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap", cfg.cls)}>
      {cfg.label}
    </span>
  );
}

export function CustomerRiskBadge({
  score,
  level
}: {
  score: number;
  level: CustomerCRMItem["riskLevel"];
}) {
  const isDanger = level === "CRITICAL" || score >= 80;
  const isWarn = !isDanger && (level === "HIGH" || level === "MEDIUM" || score >= 30);
  const Icon = isDanger || isWarn ? ShieldAlert : ShieldCheck;
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        isDanger
          ? "border-danger/25 bg-danger/10 text-danger"
          : isWarn
            ? "border-warning/25 bg-warning/10 text-warning"
            : "border-success/25 bg-success/12 text-success"
      )}
    >
      <Icon size={12} aria-hidden="true" />
      <span>{level} ({score})</span>
    </span>
  );
}

export function CustomerDetailSheet({
  customer,
  onClose
}: {
  customer: CustomerCRMItem | null;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={customer !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      side="auto"
      title={customer?.name ?? "Customer"}
      description={customer ? `Joined ${customer.joinedDate}` : undefined}
      footer={
        customer && (
          <div className="flex w-full justify-end gap-2">
            <Button type="button" variant="outline" size="md" onClick={onClose}>
              Close
            </Button>
            <Button asChild variant="primary" size="md">
              <Link href={`/admin/customers/${customer.id}`}>
                <span>Full Profile</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </Button>
          </div>
        )
      }
    >
      {customer && (
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <CustomerSegmentBadge segment={customer.segment} />
            <CustomerRiskBadge score={customer.riskScore} level={customer.riskLevel} />
          </div>

          <div className="space-y-2 rounded-[var(--radius-md)] border border-border bg-muted/40 p-4 text-xs">
            <p className="flex items-center gap-2 text-foreground break-all">
              <Mail size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
              <span>{customer.email}</span>
            </p>
            {customer.phone && (
              <p className="tabular flex items-center gap-2 text-foreground">
                <Phone size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                <span>{customer.phone}</span>
              </p>
            )}
            {customer.defaultCity && (
              <p className="flex items-center gap-2 text-muted-foreground">
                <MapPin size={14} aria-hidden="true" className="shrink-0" />
                <span>{customer.defaultCity}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Lifetime Spend
              </p>
              <p className="tabular mt-1 text-lg font-semibold text-foreground">
                {formatMoney(customer.totalSpend)}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Avg Order
              </p>
              <p className="tabular mt-1 text-lg font-semibold text-foreground">
                {formatMoney(customer.averageOrderValue)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Recent Orders
            </h3>
            {customer.recentOrders && customer.recentOrders.length > 0 ? (
              <ul className="divide-y divide-border rounded-[var(--radius-md)] border border-border">
                {customer.recentOrders.map((order) => (
                  <li key={order.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                    <div>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="tabular font-mono font-semibold text-foreground hover:text-accent hover:underline"
                      >
                        #{order.orderNumber}
                      </Link>
                      <p className="tabular text-muted-foreground">{order.date}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="tabular font-semibold text-foreground">
                        {formatMoney(order.grandTotal)}
                      </p>
                      <OrderStatusBadge status={order.status} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No orders placed yet.</p>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
}
