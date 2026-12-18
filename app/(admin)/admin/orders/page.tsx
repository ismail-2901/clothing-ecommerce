export const dynamic = "force-dynamic";

import { CheckCircle2, Clock, Download, Package, ShoppingBag } from "lucide-react";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import {
  AdminOrdersManager,
  type AdminOrderRow,
  type StatusCounts
} from "@/components/admin/admin-orders-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSearchInput } from "@/components/admin/admin-search-input";
import { Button } from "@/components/ui/button";
import { prisma } from "@/db/prisma";
import type { OrderStatus } from "@/features/orders/state-machine";
import { formatMoney } from "@/lib/utils/money";

type PageProps = {
  searchParams: Promise<{ q?: string; status?: string }>;
};

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  const { q, status } = (await searchParams) || {};
  const whereClause: Record<string, unknown> = {};

  if (status && status.trim()) {
    const st = status.trim().toUpperCase();
    whereClause.status =
      st === "RETURNED"
        ? { in: ["RETURN_REQUESTED", "RETURNED", "REFUNDED", "FAILED_DELIVERY"] }
        : (st as OrderStatus);
  }

  if (q && q.trim()) {
    const term = q.trim();
    whereClause.OR = [
      { orderNumber: { contains: term, mode: "insensitive" } },
      { guestEmail: { contains: term, mode: "insensitive" } },
      { guestPhone: { contains: term, mode: "insensitive" } },
      { user: { name: { contains: term, mode: "insensitive" } } },
      { user: { email: { contains: term, mode: "insensitive" } } },
      { user: { phone: { contains: term, mode: "insensitive" } } }
    ];
  }

  const [
    rawOrders,
    totalCount,
    pendingCount,
    confirmedCount,
    processingCount,
    packedCount,
    shippedCount,
    outForDeliveryCount,
    deliveredCount,
    cancelledCount,
    returnsCount,
    revenueAgg
  ] = await Promise.all([
    prisma.order.findMany({
      where: whereClause,
      include: {
        user: { select: { name: true, email: true, phone: true } },
        items: {
          select: {
            id: true,
            name: true,
            color: true,
            size: true,
            sku: true,
            unitPrice: true,
            quantity: true,
            lineTotal: true,
            productSnapshot: true
          }
        },
        payments: {
          select: { status: true, provider: true, providerPaymentId: true },
          take: 1,
          orderBy: { createdAt: "desc" }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 60
    }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: "CONFIRMED" } }),
    prisma.order.count({ where: { status: "PROCESSING" } }),
    prisma.order.count({ where: { status: "PACKED" } }),
    prisma.order.count({ where: { status: "SHIPPED" } }),
    prisma.order.count({ where: { status: "OUT_FOR_DELIVERY" } }),
    prisma.order.count({ where: { status: "DELIVERED" } }),
    prisma.order.count({ where: { status: "CANCELLED" } }),
    prisma.order.count({
      where: {
        status: { in: ["RETURN_REQUESTED", "RETURNED", "REFUNDED", "FAILED_DELIVERY"] }
      }
    }),
    prisma.order.aggregate({
      where: { status: { notIn: ["CANCELLED", "FAILED_DELIVERY"] } },
      _sum: { grandTotal: true }
    })
  ]);

  const counts: StatusCounts = {
    ALL: totalCount,
    PENDING: pendingCount,
    CONFIRMED: confirmedCount,
    PROCESSING: processingCount,
    PACKED: packedCount,
    SHIPPED: shippedCount,
    OUT_FOR_DELIVERY: outForDeliveryCount,
    DELIVERED: deliveredCount,
    CANCELLED: cancelledCount,
    RETURNS: returnsCount
  };

  const inTransitSum = processingCount + packedCount + shippedCount + outForDeliveryCount;
  const reviewSum = pendingCount + confirmedCount;
  const totalRevenue = revenueAgg._sum.grandTotal || 0;

  const formattedOrders: AdminOrderRow[] = rawOrders.map((o) => {
    const custSnapshot = o.customerSnapshot as Record<string, string> | null;
    const address = o.deliveryAddress as Record<string, string> | null;
    const createdDate = new Date(o.createdAt);

    return {
      id: o.id,
      orderNumber: o.orderNumber || o.id.slice(-6).toUpperCase(),
      customer: o.user?.name || custSnapshot?.name || address?.name || "Guest Customer",
      email: o.user?.email || custSnapshot?.email || o.guestEmail || "No email",
      phone: address?.phone || o.user?.phone || custSnapshot?.phone || o.guestPhone || null,
      itemsCount: o.items.reduce((acc, i) => acc + i.quantity, 0),
      firstItem: o.items[0]?.name || "Apparel Item",
      total: o.grandTotal,
      grandTotal: o.grandTotal,
      status: o.status as OrderStatus,
      paymentMethod: o.payments[0]?.provider || "COD",
      paymentStatus: o.paymentStatus || o.payments[0]?.status || "PENDING",
      date: createdDate.toLocaleDateString("en-BD", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Dhaka"
      }),
      time: createdDate.toLocaleTimeString("en-BD", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Dhaka"
      }),
      rawDate: createdDate.toISOString(),
      subtotal: o.subtotal,
      discountTotal: o.discountTotal,
      shippingTotal: o.shippingTotal,
      deliveryAddress: o.deliveryAddress as Record<string, unknown> | null,
      customerSnapshot: o.customerSnapshot as Record<string, unknown> | null,
      items: o.items.map((i) => ({
        id: i.id,
        name: i.name,
        color: i.color,
        size: i.size,
        sku: i.sku,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
        productSnapshot: i.productSnapshot as Record<string, unknown> | null
      })),
      payments: o.payments
    };
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Commerce"
        title="Orders"
        description="Manage customer transactions, enforce fulfillment transitions, and generate courier consignments."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Orders" }]}
        actions={
          <Button asChild variant="outline" size="md">
            <a href="/api/admin/export/orders" download>
              <Download size={15} aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </Button>
        }
      />

      <section aria-label="Order metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard
          label="Total Orders"
          value={totalCount}
          delta={formatMoney(totalRevenue)}
          hint="gross sales"
          icon={<ShoppingBag size={17} />}
        />
        <AdminKpiCard
          label="Awaiting Review"
          value={reviewSum}
          delta={`${pendingCount} pending`}
          tone="warning"
          href="/admin/orders?status=PENDING"
          icon={<Clock size={17} />}
        />
        <AdminKpiCard
          label="In Fulfillment"
          value={inTransitSum}
          hint="packing & transit"
          tone="accent"
          href="/admin/orders?status=PROCESSING"
          icon={<Package size={17} />}
        />
        <AdminKpiCard
          label="Delivered"
          value={deliveredCount}
          hint="completed orders"
          tone="success"
          href="/admin/orders?status=DELIVERED"
          icon={<CheckCircle2 size={17} />}
        />
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-md">
          <AdminSearchInput placeholder="Search order #, name, email, or phone…" />
        </div>
        <p className="tabular text-xs text-muted-foreground">
          Showing <strong className="font-semibold text-foreground">{formattedOrders.length}</strong>{" "}
          matching orders
        </p>
      </div>

      <AdminOrdersManager
        orders={formattedOrders}
        counts={counts}
        currentStatus={status}
        searchQuery={q}
      />
    </div>
  );
}
