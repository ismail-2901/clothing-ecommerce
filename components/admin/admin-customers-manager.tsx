"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Download, Eye, ShieldAlert, TrendingUp, Users } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSearchInput } from "@/components/admin/admin-search-input";
import {
  CustomerDetailSheet,
  CustomerRiskBadge,
  CustomerSegmentBadge
} from "@/components/admin/customers/customer-detail-sheet";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export type CustomerCRMItem = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  ordersCount: number;
  deliveredCount: number;
  cancelledCount: number;
  returnCount: number;
  totalSpend: number;
  averageOrderValue: number;
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  riskSignals: string[];
  segment: "HIGH_VALUE" | "REPEAT" | "CANCEL_HEAVY" | "RETURN_HEAVY" | "NEW" | "ACTIVE";
  joinedDate: string;
  lastOrderDate: string | null;
  defaultCity?: string | null;
  recentOrders?: Array<{
    id: string;
    orderNumber: string;
    grandTotal: number;
    status: string;
    date: string;
  }>;
};

export function AdminCustomersManager({
  customers,
  initialQuery
}: {
  customers: CustomerCRMItem[];
  initialQuery?: string;
}) {
  const [segmentFilter, setSegmentFilter] = useState<"ALL" | CustomerCRMItem["segment"]>("ALL");
  const [selected, setSelected] = useState<CustomerCRMItem | null>(null);

  const highValueCount = customers.filter((c) => c.segment === "HIGH_VALUE").length;
  const repeatCount = customers.filter((c) => c.segment === "REPEAT").length;
  const flaggedCount = customers.filter((c) => c.riskScore >= 60).length;

  const filtered = useMemo(
    () =>
      customers.filter(
        (c) => segmentFilter === "ALL" || c.segment === segmentFilter
      ),
    [customers, segmentFilter]
  );

  const segments: Array<{ id: "ALL" | CustomerCRMItem["segment"]; label: string }> = [
    { id: "ALL", label: "All" },
    { id: "HIGH_VALUE", label: "High Value" },
    { id: "REPEAT", label: "Repeat" },
    { id: "ACTIVE", label: "Active" },
    { id: "CANCEL_HEAVY", label: "Cancel Heavy" },
    { id: "RETURN_HEAVY", label: "Return Heavy" }
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Customers"
        title="Customers"
        description={
          initialQuery
            ? `Search results for "${initialQuery}".`
            : "Review lifetime value, repeat segments, and risk posture across buyer profiles."
        }
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Customers" }]}
        actions={
          <Button asChild variant="outline" size="md">
            <a href="/api/admin/export/customers" download>
              <Download size={15} aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </Button>
        }
      />

      <section aria-label="Customer metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard label="Total Accounts" value={customers.length} icon={<Users size={17} />} />
        <AdminKpiCard label="High Value" value={highValueCount} tone="accent" icon={<Award size={17} />} />
        <AdminKpiCard label="Repeat Buyers" value={repeatCount} tone="success" icon={<TrendingUp size={17} />} />
        <AdminKpiCard label="High Risk" value={flaggedCount} tone={flaggedCount > 0 ? "danger" : "default"} icon={<ShieldAlert size={17} />} />
      </section>

      <div className="w-full sm:max-w-md">
        <AdminSearchInput placeholder="Search name, email, or phone…" />
      </div>

      <AdminDataTable
        toolbar={
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {segments.map((seg) => (
              <button
                key={seg.id}
                type="button"
                onClick={() => setSegmentFilter(seg.id)}
                className={cn(
                  "inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                  segmentFilter === seg.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                )}
              >
                {seg.label}
              </button>
            ))}
          </div>
        }
        isEmpty={filtered.length === 0}
        empty={<EmptyState icon={Users} title="No customers found" description="Try clearing your search or segment filter." />}
        desktopTable={
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Segment</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3 text-right">LTV</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/customers/${c.id}`}
                      className="font-medium text-foreground hover:text-accent hover:underline"
                    >
                      {c.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{c.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <CustomerSegmentBadge segment={c.segment} />
                  </td>
                  <td className="tabular px-4 py-3 text-xs text-foreground">
                    {c.ordersCount} total · {c.deliveredCount} delivered
                  </td>
                  <td className="px-4 py-3">
                    <CustomerRiskBadge score={c.riskScore} level={c.riskLevel} />
                  </td>
                  <td className="tabular px-4 py-3 text-right font-semibold text-foreground">
                    {formatMoney(c.totalSpend)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <IconButton label={`Quick view ${c.name}`} variant="ghost" onClick={() => setSelected(c)}>
                      <Eye size={16} aria-hidden="true" />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        mobileCards={
          <>
            {filtered.map((c) => (
              <article key={c.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/admin/customers/${c.id}`} className="block truncate text-sm font-semibold text-foreground hover:underline">
                      {c.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">{c.email}</p>
                  </div>
                  <p className="tabular shrink-0 text-sm font-semibold text-foreground">
                    {formatMoney(c.totalSpend)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CustomerSegmentBadge segment={c.segment} />
                    <CustomerRiskBadge score={c.riskScore} level={c.riskLevel} />
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelected(c)}>
                    Quick View
                  </Button>
                </div>
              </article>
            ))}
          </>
        }
      />

      <CustomerDetailSheet customer={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
