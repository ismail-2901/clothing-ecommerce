import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowLeft, Lock, PackageSearch } from "lucide-react";
import { OrderReceiptCard } from "@/components/checkout/order-receipt-card";
import {
  CopyOrderNumberButton,
  OrderStatusTimeline,
  OrderTrackLookupForm,
  PrintReceiptButton
} from "@/components/checkout/order-tracking-ui";
import {
  formatOrderTimestamp,
  getOrderStatusMeta
} from "@/lib/checkout/order-status";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { storePolicies } from "@/config/store";
import { prisma } from "@/db/prisma";
import { getServerSession } from "@/lib/auth/server";
import { isInsideDhaka } from "@/lib/checkout/bd-locations";

export const dynamic = "force-dynamic";

const GUEST_ORDER_TOKEN_COOKIE = "guest_order_token";

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

type TrackOrderPageProps = {
  params: Promise<{ orderNumber: string }>;
};

export async function generateMetadata({
  params
}: TrackOrderPageProps): Promise<Metadata> {
  const { orderNumber } = await params;
  const decoded = safeDecodeURIComponent(orderNumber).trim();
  return {
    title: `Order ${decoded} – Track Order – Elaris`,
    description: `Live fulfillment status for Elaris order ${decoded}.`,
    robots: { index: false, follow: false }
  };
}

export default async function TrackOrderPage({ params }: TrackOrderPageProps) {
  const { orderNumber: rawParam } = await params;
  const lookup = safeDecodeURIComponent(rawParam).trim();

  const order = await prisma.order.findFirst({
    where: { OR: [{ orderNumber: lookup }, { id: lookup }] },
    include: {
      history: { orderBy: { createdAt: "asc" } },
      items: true,
      payments: { orderBy: { createdAt: "desc" } }
    }
  });

  if (!order) {
    return (
      <div className="container-shell max-w-3xl space-y-8 py-8 sm:py-12">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Track Order", href: "/track" },
            { label: lookup || "Not Found" }
          ]}
          className="text-xs"
        />
        <EmptyState
          icon={PackageSearch}
          title={`Order "${lookup}" not found`}
          description="Double-check the order number from your confirmation screen or email and try again."
          action={
            <Button asChild variant="outline" size="md">
              <Link href="/shop">Continue shopping</Link>
            </Button>
          }
          className="py-12"
        />
        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-6">
          <OrderTrackLookupForm key={lookup} initialValue={lookup} />
        </section>
      </div>
    );
  }

  const session = await getServerSession();
  const callerId = session?.userId ?? null;
  const isOwner = Boolean(callerId && order.userId === callerId);

  let isAdmin = false;
  if (callerId && !isOwner) {
    const adminRole = await prisma.userRole.findFirst({
      where: { userId: callerId, role: { name: { in: ["ADMIN", "SUPER_ADMIN"] } } },
      select: { roleId: true }
    });
    isAdmin = Boolean(adminRole);
  }

  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_ORDER_TOKEN_COOKIE)?.value;
  const isGuestAuthorized = Boolean(
    !order.userId && order.guestToken && guestToken === order.guestToken
  );
  const isAuthorized = isOwner || isAdmin || isGuestAuthorized;

  const addr = (order.deliveryAddress ?? {}) as Record<string, string | undefined>;
  const customer = (order.customerSnapshot ?? {}) as Record<string, string | undefined>;
  const city = addr.city || "Dhaka";
  const etaLabel = isInsideDhaka(city)
    ? storePolicies.shipping.dhakaDays
    : storePolicies.shipping.outsideDhakaDays;
  const statusMeta = getOrderStatusMeta(order.status);
  const primaryPayment =
    order.payments.find((p) => p.status === "PAID") ?? order.payments[0];
  const paymentLabel =
    (primaryPayment?.provider || "COD") === "COD"
      ? "Cash on Delivery"
      : primaryPayment?.provider || "Cash on Delivery";
  const totalPieces = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const placedAt = formatOrderTimestamp(order.createdAt.toISOString());
  const historyEntries = order.history.map((h) => ({
    status: h.newStatus,
    note: isAuthorized ? h.note : null,
    createdAt: h.createdAt.toISOString()
  }));

  return (
    <div className="container-shell max-w-4xl space-y-8 py-8 sm:py-12">
      <div className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Track Order", href: "/track" },
            { label: order.orderNumber }
          ]}
          className="text-xs print:hidden"
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
              {placedAt && (
                <span className="tabular text-xs text-muted-foreground">Placed {placedAt}</span>
              )}
            </div>
            <h1
              data-testid="tracked-order-number"
              className="tabular break-words font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]"
            >
              {order.orderNumber}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <CopyOrderNumberButton orderNumber={order.orderNumber} />
            {isAuthorized && <PrintReceiptButton />}
          </div>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section
          aria-labelledby="tracking-timeline-heading"
          className="space-y-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-7"
        >
          <div className="border-b border-border pb-4">
            <h2
              id="tracking-timeline-heading"
              className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground"
            >
              Delivery Timeline
            </h2>
          </div>
          <OrderStatusTimeline currentStatus={order.status} history={historyEntries} />
        </section>

        {isAuthorized ? (
          <OrderReceiptCard
            placedAt={placedAt}
            paymentLabel={paymentLabel}
            etaLabel={etaLabel}
            recipientName={customer.name || addr.name || "Customer"}
            recipientPhone={customer.phone}
            destinationLine={
              [addr.line1, addr.line2, addr.area, addr.city, addr.postalCode]
                .filter(Boolean)
                .join(", ") || city
            }
            items={order.items.map((item) => ({
              id: item.id,
              name: item.name,
              sku: item.sku,
              color: item.color,
              size: item.size,
              quantity: item.quantity,
              price: item.unitPrice,
              lineTotal: item.lineTotal
            }))}
            subtotalMinor={order.subtotal}
            discountMinor={order.discountTotal}
            shippingMinor={order.shippingTotal}
            totalMinor={order.grandTotal}
          />
        ) : (
          <section
            aria-labelledby="shipment-summary-heading"
            className="space-y-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-7"
          >
            <div className="border-b border-border pb-4">
              <h2
                id="shipment-summary-heading"
                className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground"
              >
                Shipment Overview
              </h2>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Items</dt>
                <dd className="tabular mt-1 font-medium text-foreground">
                  {totalPieces} {totalPieces === 1 ? "piece" : "pieces"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Payment</dt>
                <dd className="mt-1 font-medium text-foreground">{paymentLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Estimated Delivery</dt>
                <dd className="mt-1 font-medium text-foreground">{etaLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Destination</dt>
                <dd className="mt-1 font-medium text-foreground">{city}, Bangladesh</dd>
              </div>
            </dl>

            <div className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-border bg-background p-4 text-xs text-muted-foreground print:hidden">
              <Lock size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-foreground" />
              <p className="leading-relaxed">
                Full recipient details and itemized pricing are hidden on public tracking links.{" "}
                <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
                  Sign in
                </Link>{" "}
                to view your full receipt.
              </p>
            </div>
          </section>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
        <Link
          href="/track"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Track another order</span>
        </Link>
        <Button asChild variant="outline" size="md">
          <Link href="/shop">Continue shopping</Link>
        </Button>
      </div>
    </div>
  );
}
