export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, MapPin, ShoppingCart, TrendingUp, Users } from "lucide-react";
import { AdminDashboardSalesChart } from "@/components/admin/admin-dashboard-sales-chart";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { OrderStatusBadge } from "@/components/admin/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/db/prisma";
import {
  analyticsCreatedAtFilter,
  analyticsSince,
  getAnalyticsStartAt
} from "@/features/admin/analytics";
import { getServerUser } from "@/lib/auth/server";
import { formatMoney } from "@/lib/utils/money";

function subDays(days: number) {
  return new Date(Date.now() - days * 86400000);
}

export default async function AdminAnalyticsPage() {
  const user = await getServerUser();
  const isAdmin =
    user?.roles?.some(
      (ur) => ur.role.name === "ADMIN" || ur.role.name === "SUPER_ADMIN"
    ) ?? false;
  if (!isAdmin) redirect("/login");

  const analyticsStartAt = await getAnalyticsStartAt();
  const analyticsCreatedAt = analyticsCreatedAtFilter(analyticsStartAt);
  const newCustomersSince = analyticsSince(analyticsStartAt, subDays(30));

  const [
    revenueAgg,
    totalCustomers,
    newCustomers,
    topProductsDb,
    statusBreakdown,
    ordersWithAddress
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { ...analyticsCreatedAt, status: { notIn: ["CANCELLED", "FAILED_DELIVERY"] } },
      _sum: { grandTotal: true },
      _count: { id: true }
    }),
    prisma.user.count({ where: { deletedAt: null, ...analyticsCreatedAt } }),
    prisma.user.count({ where: { deletedAt: null, createdAt: { gte: newCustomersSince } } }),
    prisma.orderItem.groupBy({
      where: analyticsCreatedAt,
      by: ["productId"],
      _sum: { quantity: true, lineTotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5
    }),
    prisma.order.groupBy({
      where: analyticsCreatedAt,
      by: ["status"],
      _count: { id: true }
    }),
    prisma.order.findMany({
      where: { ...analyticsCreatedAt, status: { notIn: ["CANCELLED", "FAILED_DELIVERY"] } },
      select: { grandTotal: true, deliveryAddress: true }
    })
  ]);

  const totalRev = revenueAgg._sum.grandTotal ?? 0;
  const orderCount = revenueAgg._count.id;
  const aov = orderCount > 0 ? Math.round(totalRev / orderCount) : 0;
  const conversionRate =
    totalCustomers > 0 ? `${((orderCount / totalCustomers) * 100).toFixed(1)}%` : "0.0%";

  const productIds = topProductsDb
    .map((p) => p.productId)
    .filter((id): id is string => id !== null);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, slug: true }
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const regionMap: Record<string, { count: number; total: number }> = {};
  for (const o of ordersWithAddress) {
    const addr = o.deliveryAddress as Record<string, unknown> | null;
    const city = typeof addr?.city === "string" ? addr.city.trim() : "";
    const region = /chattogram|chittagong/i.test(city)
      ? "Chattogram"
      : /sylhet/i.test(city)
        ? "Sylhet"
        : /rajshahi|khulna/i.test(city)
          ? "Rajshahi & Khulna"
          : "Dhaka";
    if (!regionMap[region]) regionMap[region] = { count: 0, total: 0 };
    regionMap[region].count++;
    regionMap[region].total += o.grandTotal;
  }

  const totalStatusOrders = statusBreakdown.reduce((sum, s) => sum + s._count.id, 0);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Intelligence"
        title="Analytics"
        description="Revenue velocity, average order value, regional demand, and top-selling silhouettes."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Analytics" }]}
        actions={
          <Button asChild variant="outline" size="md">
            <a href="/api/admin/export/orders" download>
              <Download size={15} aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </Button>
        }
      />

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard label="Net Revenue" value={formatMoney(totalRev)} tone="accent" icon={<TrendingUp size={17} />} />
        <AdminKpiCard label="Order Count" value={orderCount.toLocaleString()} delta={conversionRate} hint="orders / users" icon={<ShoppingCart size={17} />} />
        <AdminKpiCard label="Avg Order Value" value={formatMoney(aov)} tone="success" />
        <AdminKpiCard label="New Customers (30d)" value={newCustomers.toLocaleString()} hint={`${totalCustomers} total`} icon={<Users size={17} />} />
      </section>

      <AdminDashboardSalesChart />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Top Products
          </h2>
          {topProductsDb.length === 0 ? (
            <p className="text-xs text-muted-foreground">No sales recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border text-xs">
              {topProductsDb.map((row, idx) => {
                const prod = row.productId ? productMap.get(row.productId) : null;
                return (
                  <li key={`${row.productId ?? idx}`} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      {prod ? (
                        <Link href={`/admin/products/${prod.id}/edit`} className="block truncate font-medium text-foreground hover:text-accent hover:underline">
                          {prod.name}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">Archived product</span>
                      )}
                      <p className="tabular text-muted-foreground">{row._sum.quantity ?? 0} units sold</p>
                    </div>
                    <span className="tabular shrink-0 font-semibold text-foreground">
                      {formatMoney(row._sum.lineTotal ?? 0)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 space-y-4">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <MapPin size={14} aria-hidden="true" />
            <span>Regional Demand</span>
          </h2>
          {Object.keys(regionMap).length === 0 ? (
            <p className="text-xs text-muted-foreground">No regional data yet.</p>
          ) : (
            <ul className="space-y-3 text-xs">
              {Object.entries(regionMap).map(([region, stats]) => {
                const pct = ordersWithAddress.length > 0 ? Math.round((stats.count / ordersWithAddress.length) * 100) : 0;
                return (
                  <li key={region} className="space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="font-medium text-foreground">{region}</span>
                      <span className="tabular text-muted-foreground">
                        {formatMoney(stats.total)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Order Status Mix
          </h2>
          {statusBreakdown.length === 0 ? (
            <p className="text-xs text-muted-foreground">No orders yet.</p>
          ) : (
            <ul className="space-y-2.5 text-xs">
              {statusBreakdown.map((row) => {
                const pct = totalStatusOrders > 0 ? Math.round((row._count.id / totalStatusOrders) * 100) : 0;
                return (
                  <li key={row.status} className="flex items-center justify-between gap-2">
                    <OrderStatusBadge status={row.status} />
                    <span className="tabular font-medium text-foreground">
                      {row._count.id} ({pct}%)
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
