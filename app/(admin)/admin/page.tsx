export const dynamic = "force-dynamic";

import Link from "next/link";
import type { Prisma } from "@prisma/client";
import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  Package,
  ShieldAlert,
  ShoppingCart,
  TrendingUp,
  Users
} from "lucide-react";
import { AdminDashboardSalesChart } from "@/components/admin/admin-dashboard-sales-chart";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { OrderStatusBadge, PaymentMethodBadge } from "@/components/admin/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { prisma } from "@/db/prisma";
import { formatMoney } from "@/lib/utils/money";

type LowStockVariant = Prisma.ProductVariantGetPayload<{
  include: { product: { select: { name: true; slug: true } } };
}>;
type RecentOrder = Prisma.OrderGetPayload<{
  include: {
    user: { select: { name: true; email: true } };
    items: { select: { name: true; quantity: true } };
    payments: { select: { provider: true; status: true } };
  };
}>;
type CategoryWithCount = Prisma.CategoryGetPayload<{
  include: { _count: { select: { products: true } } };
}>;

export default async function AdminDashboardPage() {
  let orderStats = { _sum: { grandTotal: 0 }, _count: { id: 0 } };
  let customerCount = 0;
  let pendingCount = 0;
  let packedCount = 0;
  let failedCount = 0;
  let riskCount = 0;
  let lowStockVariants: LowStockVariant[] = [];
  let recentOrders: RecentOrder[] = [];
  let categories: CategoryWithCount[] = [];

  try {
    const results = await Promise.all([
      prisma.order.aggregate({
        where: { status: { notIn: ["CANCELLED", "FAILED_DELIVERY"] } },
        _sum: { grandTotal: true },
        _count: { id: true }
      }),
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "PACKED" } }),
      prisma.order.count({ where: { status: "FAILED_DELIVERY" } }),
      prisma.riskAssessment.count({ where: { level: { in: ["HIGH", "CRITICAL"] } } }),
      prisma.productVariant.findMany({
        where: { stockQuantity: { lte: 5 }, deletedAt: null },
        include: { product: { select: { name: true, slug: true } } },
        take: 6
      }),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true, email: true } },
          items: { take: 1, select: { name: true, quantity: true } },
          payments: { select: { provider: true, status: true }, take: 1, orderBy: { createdAt: "desc" } }
        }
      }),
      prisma.category.findMany({
        take: 5,
        include: { _count: { select: { products: true } } }
      })
    ]);

    orderStats = (results[0] as typeof orderStats) ?? orderStats;
    customerCount = results[1] ?? 0;
    pendingCount = results[2] ?? 0;
    packedCount = results[3] ?? 0;
    failedCount = results[4] ?? 0;
    riskCount = results[5] ?? 0;
    lowStockVariants = (results[6] as LowStockVariant[]) ?? [];
    recentOrders = (results[7] as RecentOrder[]) ?? [];
    categories = (results[8] as CategoryWithCount[]) ?? [];
  } catch (err) {
    console.error("[AdminDashboardPage] Query fallback:", err);
  }

  const totalRevenue = orderStats._sum.grandTotal ?? 0;
  const totalOrders = orderStats._count.id;
  const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
  const totalCatProducts = categories.reduce((sum, c) => sum + c._count.products, 0);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Live store revenue, fulfillment queue, low-stock alerts, and risk posture."
        actions={
          <Button asChild variant="outline" size="md">
            <a href="/api/admin/export/orders" download>
              <Download size={15} aria-hidden="true" />
              <span>Export Orders</span>
            </a>
          </Button>
        }
      />

      <section aria-label="Store KPIs" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard
          label="Gross Revenue"
          value={formatMoney(totalRevenue)}
          delta={`AOV ${formatMoney(aov)}`}
          tone="accent"
          icon={<TrendingUp size={17} />}
        />
        <AdminKpiCard
          label="Active Orders"
          value={totalOrders.toLocaleString()}
          delta={`${pendingCount} pending`}
          hint={`${packedCount} packed`}
          href="/admin/orders"
          icon={<ShoppingCart size={17} />}
        />
        <AdminKpiCard
          label="Customers"
          value={customerCount.toLocaleString()}
          hint="registered accounts"
          tone="success"
          href="/admin/customers"
          icon={<Users size={17} />}
        />
        <AdminKpiCard
          label="Risk & Exceptions"
          value={riskCount + failedCount}
          delta={`${riskCount} high risk`}
          hint={`${failedCount} failed delivery`}
          tone={riskCount + failedCount > 0 ? "danger" : "success"}
          href="/admin/risk"
          icon={<ShieldAlert size={17} />}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <AdminDashboardSalesChart />

        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Low Stock Watchlist
            </h2>
            <Link href="/admin/inventory?status=low" className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
              <span>View all</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          {lowStockVariants.length === 0 ? (
            <p className="rounded-[var(--radius-sm)] border border-success/25 bg-success/10 px-3 py-4 text-xs text-success">
              All active SKUs are above the low-stock threshold.
            </p>
          ) : (
            <ul className="divide-y divide-border text-xs">
              {lowStockVariants.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/products/${v.productId}/edit`}
                      className="block truncate font-medium text-foreground hover:text-accent hover:underline"
                    >
                      {v.product.name}
                    </Link>
                    <p className="tabular font-mono text-[11px] text-muted-foreground">
                      {v.sku} · {v.color}/{v.size}
                    </p>
                  </div>
                  <span
                    className={
                      v.stockQuantity <= 0
                        ? "tabular shrink-0 rounded-full border border-danger/25 bg-danger/10 px-2 py-0.5 font-semibold text-danger"
                        : "tabular shrink-0 rounded-full border border-warning/25 bg-warning/10 px-2 py-0.5 font-semibold text-warning"
                    }
                  >
                    {v.stockQuantity <= 0 ? "Out" : `${v.stockQuantity} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <section className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Package size={15} aria-hidden="true" />
              <span>Recent Orders</span>
            </h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-accent hover:underline">
              All orders
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5">Payment</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="tabular font-mono font-semibold text-foreground hover:text-accent hover:underline"
                        >
                          #{order.orderNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {order.user?.name || order.guestEmail || "Guest"}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentMethodBadge
                          method={order.payments[0]?.provider ?? "COD"}
                          status={order.paymentStatus}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="tabular px-4 py-3 text-right font-semibold text-foreground">
                        {formatMoney(order.grandTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Catalog Mix
            </h2>
            <Link href="/admin/categories" className="text-xs font-semibold text-accent hover:underline">
              Manage
            </Link>
          </div>
          {categories.length === 0 ? (
            <p className="text-xs text-muted-foreground">No categories yet.</p>
          ) : (
            <ul className="space-y-3">
              {categories.map((cat) => {
                const pct =
                  totalCatProducts > 0
                    ? Math.round((cat._count.products / totalCatProducts) * 100)
                    : 0;
                return (
                  <li key={cat.id} className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-medium text-foreground">{cat.name}</span>
                      <span className="tabular text-muted-foreground">
                        {cat._count.products} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {lowStockVariants.length > 0 && (
            <Link
              href="/admin/inventory?status=low"
              className="mt-2 flex items-center gap-2 rounded-[var(--radius-sm)] border border-warning/25 bg-warning/10 px-3 py-2.5 text-xs font-medium text-warning hover:opacity-90"
            >
              <AlertTriangle size={14} aria-hidden="true" className="shrink-0" />
              <span>Review {lowStockVariants.length} low-stock SKU(s)</span>
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}
