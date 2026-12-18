export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";
import { AdminOrderDetailActions } from "@/components/admin/admin-order-detail-actions";
import { AdminOrderStatusUpdater } from "@/components/admin/admin-order-status-updater";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  OrderFulfillmentStepper,
  OrderHistoryCard,
  OrderItemsCard,
  OrderSidebarCards
} from "@/components/admin/orders/order-detail-cards";
import { prisma } from "@/db/prisma";
import type { OrderStatus } from "@/features/orders/state-machine";
import { getServerUser } from "@/lib/auth/server";

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminOrderDetailPage({ params }: PageProps) {
  const user = await getServerUser();
  const isAdmin =
    user?.roles?.some(
      (ur) => ur.role.name === "ADMIN" || ur.role.name === "SUPER_ADMIN"
    ) ?? false;
  if (!isAdmin) redirect("/login");

  const { id } = await params;

  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: {
        include: {
          product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } },
          variant: { select: { sku: true, color: true, size: true } }
        }
      },
      history: { orderBy: { createdAt: "desc" } },
      riskAssessment: { include: { signals: true } },
      payments: { orderBy: { createdAt: "desc" }, take: 2 }
    }
  });

  if (!order) notFound();

  const deliveryAddress = order.deliveryAddress as Record<string, string> | null;
  const customerSnapshot = order.customerSnapshot as Record<string, string> | null;
  const customerName =
    order.user?.name || customerSnapshot?.name || deliveryAddress?.name || "Guest Customer";
  const customerEmail =
    order.user?.email || customerSnapshot?.email || order.guestEmail || "No email";
  const customerPhone =
    deliveryAddress?.phone ||
    order.user?.phone ||
    customerSnapshot?.phone ||
    order.guestPhone ||
    null;

  const paymentProvider = order.payments[0]?.provider || "COD";
  const paymentStatus = order.paymentStatus || order.payments[0]?.status || "PENDING";
  const paymentRef = order.payments[0]?.providerPaymentId ?? null;

  const printableOrder = {
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    status: order.status,
    paymentStatus: order.paymentStatus,
    subtotal: order.subtotal,
    discountTotal: order.discountTotal,
    shippingTotal: order.shippingTotal,
    grandTotal: order.grandTotal,
    user: order.user,
    customerSnapshot,
    deliveryAddress,
    items: order.items.map((i) => ({
      id: i.id,
      name: i.name,
      color: i.color || i.variant?.color,
      size: i.size || i.variant?.size,
      sku: i.sku || i.variant?.sku,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
      productSnapshot: i.productSnapshot as Record<string, unknown> | null
    })),
    payments: order.payments
  };

  const detailItems = order.items.map((i) => ({
    id: i.id,
    name: i.name,
    color: i.color || i.variant?.color,
    size: i.size || i.variant?.size,
    sku: i.sku || i.variant?.sku,
    unitPrice: i.unitPrice,
    quantity: i.quantity,
    lineTotal: i.lineTotal,
    imageUrl: i.product?.images?.[0]?.url ?? null
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Order Detail"
        title={`Order #${order.orderNumber}`}
        description={`Placed ${new Date(order.createdAt).toLocaleString("en-BD", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Dhaka"
        })}`}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Orders", href: "/admin/orders" },
          { label: `#${order.orderNumber}` }
        ]}
        actions={<AdminOrderDetailActions order={printableOrder} />}
      />

      <OrderFulfillmentStepper status={order.status as OrderStatus} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <AdminOrderStatusUpdater
            orderId={order.id}
            currentStatus={order.status as OrderStatus}
          />
          <OrderItemsCard
            items={detailItems}
            subtotal={order.subtotal}
            discountTotal={order.discountTotal}
            shippingTotal={order.shippingTotal}
            grandTotal={order.grandTotal}
          />
          <OrderHistoryCard
            history={order.history.map((h) => ({
              id: h.id,
              status: h.newStatus,
              note: h.note,
              createdAt: h.createdAt
            }))}
          />
        </div>

        <aside aria-label="Order metadata" className="min-w-0">
          <OrderSidebarCards
            customerId={order.user?.id}
            customerName={customerName}
            customerEmail={customerEmail}
            customerPhone={customerPhone}
            deliveryAddress={deliveryAddress}
            paymentProvider={paymentProvider}
            paymentStatus={paymentStatus}
            paymentRef={paymentRef}
            riskScore={order.riskAssessment?.score ?? null}
            riskLevel={order.riskAssessment?.level ?? null}
            riskSignals={order.riskAssessment?.signals.map((s) => ({
              id: s.id,
              label: s.label,
              weight: s.weight
            }))}
          />
        </aside>
      </div>
    </div>
  );
}
