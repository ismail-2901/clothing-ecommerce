import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CreditCard, MapPin, Package } from "lucide-react";
import { OrderTimeline } from "@/components/account/order-timeline";
import {
  CopyOrderNumberButton,
  PrintReceiptButton
} from "@/components/checkout/order-tracking-ui";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Price } from "@/components/ui/price";
import { prisma } from "@/db/prisma";
import { getServerSession } from "@/lib/auth/server";
import {
  formatOrderTimestamp,
  getOrderStatusMeta
} from "@/lib/checkout/order-status";
import { formatMoney } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function AccountOrderDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session?.userId) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/account/orders/${id}`)}`);
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: {
            include: { images: { orderBy: { position: "asc" }, take: 1 } }
          }
        }
      },
      history: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "desc" }, take: 1 }
    }
  });

  // Authoritative IDOR protection — only the order owner may view this record
  if (!order || order.userId !== session.userId) {
    notFound();
  }

  const statusMeta = getOrderStatusMeta(order.status);
  const deliveryAddress = (order.deliveryAddress ?? {}) as Record<
    string,
    string | undefined
  >;
  const placedAt = formatOrderTimestamp(order.createdAt.toISOString());
  const latestPayment = order.payments[0];
  const paymentProvider =
    (latestPayment?.provider || "COD") === "COD"
      ? "Cash on Delivery"
      : latestPayment?.provider || "Cash on Delivery";

  return (
    <div className="container-shell max-w-5xl space-y-8 py-8 sm:py-12">
      <div className="space-y-4 border-b border-border pb-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Account", href: "/account" },
            { label: "Orders", href: "/account/orders" },
            { label: order.orderNumber }
          ]}
          className="text-xs print:hidden"
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
              {placedAt && (
                <span className="tabular text-xs text-muted-foreground">
                  Placed {placedAt}
                </span>
              )}
            </div>
            <h1 className="tabular font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
              {order.orderNumber}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <CopyOrderNumberButton orderNumber={order.orderNumber} />
            <PrintReceiptButton />
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)]">
        {/* Left column: Timeline + Line Items */}
        <div className="space-y-6">
          <section
            aria-labelledby="order-timeline-heading"
            className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm sm:p-6"
          >
            <div className="border-b border-border pb-4">
              <h2
                id="order-timeline-heading"
                className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground"
              >
                Order Progress
              </h2>
            </div>
            <OrderTimeline
              status={order.status}
              history={order.history.map((h) => ({
                status: h.newStatus,
                note: h.note,
                createdAt: h.createdAt
              }))}
              variant="detailed"
            />
          </section>

          <section
            aria-labelledby="order-items-heading"
            className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface shadow-sm"
          >
            <div className="flex items-center gap-2 border-b border-border px-5 py-4 sm:px-6">
              <Package size={16} aria-hidden="true" className="text-muted-foreground" />
              <h2
                id="order-items-heading"
                className="tabular text-sm font-semibold text-foreground"
              >
                Items ({order.items.length})
              </h2>
            </div>

            <ul className="divide-y divide-border">
              {order.items.map((item) => {
                const snapshot = item.productSnapshot as Record<
                  string,
                  string | undefined
                > | null;
                const itemImg =
                  snapshot?.image ||
                  item.product?.images?.[0]?.url ||
                  "/elaris-women.jpg";
                const itemName = snapshot?.name || item.name;
                const itemColor = snapshot?.color || item.color;
                const itemSize = snapshot?.size || item.size;

                return (
                  <li key={item.id} className="flex gap-4 p-5 sm:px-6">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-border bg-muted">
                      <Image
                        src={itemImg}
                        alt={itemName}
                        fill
                        className="object-cover"
                        sizes="64px"
                        unoptimized={itemImg.startsWith("/")}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {itemName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {itemColor} &middot; Size {itemSize}
                      </p>
                      <p className="tabular text-xs text-muted-foreground">
                        {formatMoney(item.unitPrice)} &times; {item.quantity}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Price amountMinor={item.lineTotal} size="sm" />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Right column: Totals + Shipping Address + Payment */}
        <div className="space-y-6">
          <section
            aria-labelledby="order-totals-heading"
            className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm sm:p-6"
          >
            <h2
              id="order-totals-heading"
              className="text-sm font-semibold text-foreground"
            >
              Order summary
            </h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="tabular font-medium text-foreground">
                  {formatMoney(order.subtotal)}
                </dd>
              </div>
              {order.discountTotal > 0 && (
                <div className="flex items-center justify-between gap-3 text-success">
                  <dt>Discount</dt>
                  <dd className="tabular font-medium">
                    &minus;{formatMoney(order.discountTotal)}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd className="tabular font-medium text-foreground">
                  {order.shippingTotal === 0
                    ? "Free"
                    : formatMoney(order.shippingTotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                <dt className="font-semibold text-foreground">Total</dt>
                <dd>
                  <Price amountMinor={order.grandTotal} size="md" />
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="order-shipping-heading"
            className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm sm:p-6"
          >
            <h2
              id="order-shipping-heading"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <MapPin size={16} aria-hidden="true" className="text-muted-foreground" />
              <span>Shipping address</span>
            </h2>
            <address className="not-italic space-y-0.5 text-sm leading-relaxed text-muted-foreground">
              {deliveryAddress.name && (
                <p className="font-medium text-foreground">
                  {deliveryAddress.name}
                </p>
              )}
              {deliveryAddress.line1 && <p>{deliveryAddress.line1}</p>}
              {deliveryAddress.line2 && <p>{deliveryAddress.line2}</p>}
              <p>
                {deliveryAddress.city}
                {deliveryAddress.area ? `, ${deliveryAddress.area}` : ""}
              </p>
              {deliveryAddress.postalCode && (
                <p className="tabular">{deliveryAddress.postalCode}</p>
              )}
              {deliveryAddress.phone && (
                <p className="tabular pt-1 text-foreground">
                  {deliveryAddress.phone}
                </p>
              )}
            </address>
          </section>

          <section
            aria-labelledby="order-payment-heading"
            className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm sm:p-6"
          >
            <h2
              id="order-payment-heading"
              className="flex items-center gap-2 text-sm font-semibold text-foreground"
            >
              <CreditCard size={16} aria-hidden="true" className="text-muted-foreground" />
              <span>Payment</span>
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Method</dt>
                <dd className="font-medium text-foreground">{paymentProvider}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <Badge
                    variant={
                      order.paymentStatus === "PAID"
                        ? "success"
                        : order.paymentStatus === "FAILED"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {order.paymentStatus.replaceAll("_", " ").toLowerCase()}
                  </Badge>
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 print:hidden">
        <Link
          href="/account/orders"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to orders</span>
        </Link>
        <Link
          href="/account/support"
          className="inline-flex min-h-[44px] items-center text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          Need help with this order?
        </Link>
      </div>
    </div>
  );
}
