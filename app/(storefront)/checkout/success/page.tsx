"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Mail, PackageSearch } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { OrderReceiptCard } from "@/components/checkout/order-receipt-card";
import {
  CopyOrderNumberButton,
  OrderStatusTimeline,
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
import { Skeleton } from "@/components/ui/skeleton";
import { storePolicies } from "@/config/store";
import { isInsideDhaka } from "@/lib/checkout/bd-locations";
import {
  readLastOrderSnapshot,
  type CheckoutOrderSnapshot
} from "@/lib/checkout/checkout-session";

const emptySubscribe = () => () => {};

type ApiOrderPayload = {
  order?: {
    orderNumber: string;
    status: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    paymentProvider?: string;
    subtotal: number;
    discountTotal?: number;
    shippingTotal: number;
    grandTotal: number;
    createdAt: string;
    deliveryAddress?: {
      line1?: string;
      line2?: string;
      area?: string;
      city?: string;
      postalCode?: string;
    };
    items?: Array<{
      id?: string;
      name: string;
      sku?: string;
      color?: string;
      size?: string;
      unitPrice: number;
      quantity: number;
      lineTotal?: number;
      image?: string;
    }>;
  };
};

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<SuccessPageSkeleton />}>
      <CheckoutSuccessGate />
    </Suspense>
  );
}

function SuccessPageSkeleton() {
  return (
    <div className="container-shell space-y-8 py-8 sm:py-12">
      <Skeleton className="h-44 w-full rounded-[var(--radius-lg)]" />
      <div className="grid gap-8 lg:grid-cols-2">
        <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />
        <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />
      </div>
    </div>
  );
}

function CheckoutSuccessGate() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const searchParams = useSearchParams();
  const queryOrderId = searchParams.get("orderId")?.trim() || "";
  const queryName = searchParams.get("name")?.trim() || "";
  const queryTotalRaw = Number(searchParams.get("total"));
  const queryTotal = Number.isFinite(queryTotalRaw) && queryTotalRaw > 0 ? queryTotalRaw : 0;

  if (!mounted) return <SuccessPageSkeleton />;

  return (
    <CheckoutSuccessBody
      key={queryOrderId || "latest"}
      queryOrderId={queryOrderId}
      queryName={queryName}
      queryTotal={queryTotal}
    />
  );
}

function CheckoutSuccessBody({
  queryOrderId,
  queryName,
  queryTotal
}: {
  queryOrderId: string;
  queryName: string;
  queryTotal: number;
}) {
  const { clearCart } = useCart();
  const clearedRef = useRef(false);

  const [order, setOrder] = useState<CheckoutOrderSnapshot | null>(() => {
    const snap = readLastOrderSnapshot(queryOrderId || undefined);
    if (snap) return snap;
    if (!queryOrderId) return null;
    return {
      orderNumber: queryOrderId,
      status: "PENDING",
      customerName: queryName || "Customer",
      email: "",
      phone: "",
      address: "",
      city: "Dhaka",
      paymentMethod: "COD",
      subtotal: queryTotal,
      discountTotal: 0,
      shippingFee: 0,
      total: queryTotal,
      createdAt: new Date().toISOString(),
      items: []
    };
  });

  useEffect(() => {
    if (!clearedRef.current && queryOrderId) {
      clearedRef.current = true;
      void clearCart();
    }
  }, [clearCart, queryOrderId]);

  useEffect(() => {
    if (!queryOrderId) return;
    let cancelled = false;

    fetch(`/api/orders/${encodeURIComponent(queryOrderId)}`)
      .then((res) => (res.ok ? (res.json() as Promise<ApiOrderPayload>) : null))
      .then((data) => {
        if (cancelled || !data?.order) return;
        const o = data.order;
        const addr = o.deliveryAddress ?? {};
        setOrder({
          orderNumber: o.orderNumber,
          status: o.status || "PENDING",
          customerName: o.customerName || queryName || "Customer",
          email: o.customerEmail || "",
          phone: o.customerPhone || "",
          address: [addr.line1, addr.line2].filter(Boolean).join(", "),
          city: addr.city || "Dhaka",
          area: addr.area || undefined,
          postalCode: addr.postalCode || undefined,
          paymentMethod: o.paymentProvider || "COD",
          subtotal: o.subtotal,
          discountTotal: o.discountTotal ?? 0,
          shippingFee: o.shippingTotal,
          total: o.grandTotal,
          createdAt: o.createdAt,
          items: (o.items ?? []).map((item) => ({
            id: item.id,
            name: item.name,
            sku: item.sku,
            color: item.color,
            size: item.size,
            price: item.unitPrice,
            quantity: item.quantity,
            lineTotal: item.lineTotal,
            image: item.image
          }))
        });
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [queryOrderId, queryName]);

  if (!order) {
    return (
      <div className="container-shell py-12">
        <EmptyState
          icon={PackageSearch}
          title="No recent order confirmation found"
          description="If you already placed an order, enter your order number on our tracking page to view its live status."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild variant="primary" size="md">
                <Link href="/track">Track an order</Link>
              </Button>
              <Button asChild variant="outline" size="md">
                <Link href="/shop">Continue shopping</Link>
              </Button>
            </div>
          }
          className="py-16"
        />
      </div>
    );
  }

  const firstName = order.customerName.trim().split(/\s+/)[0] || "Client";
  const statusMeta = getOrderStatusMeta(order.status);
  const etaLabel = isInsideDhaka(order.city)
    ? storePolicies.shipping.dhakaDays
    : storePolicies.shipping.outsideDhakaDays;
  const trackHref = `/track/${encodeURIComponent(order.orderNumber)}`;
  const destinationLine = [order.address, order.area, order.city, order.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="container-shell space-y-8 py-8 sm:py-12">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Checkout", href: "/checkout" },
          { label: "Confirmation" }
        ]}
        className="text-xs print:hidden"
      />

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-10 print:border-0 print:p-0">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-3">
              <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-success text-accent-foreground">
                <Check size={20} strokeWidth={2.5} />
              </span>
              <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
                Thank you, {firstName}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                Your order is confirmed and queued for dispatch. We will send SMS and email updates as your parcel moves through fulfillment.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="rounded-[var(--radius-md)] border border-border bg-background px-4 py-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  Order Number
                </p>
                <p data-testid="confirmed-order-number" className="tabular font-mono text-base font-semibold text-foreground">
                  {order.orderNumber}
                </p>
              </div>
              <CopyOrderNumberButton orderNumber={order.orderNumber} />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 print:hidden">
            <Button asChild variant="primary" size="md">
              <Link href={trackHref}>
                <span>Track order</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </Button>
            <PrintReceiptButton />
            <Button asChild variant="outline" size="md">
              <Link href="/shop">Continue shopping</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <OrderReceiptCard
          placedAt={formatOrderTimestamp(order.createdAt)}
          paymentLabel={order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}
          etaLabel={etaLabel}
          recipientName={order.customerName}
          recipientPhone={order.phone || undefined}
          destinationLine={destinationLine || order.city}
          items={order.items}
          subtotalMinor={order.subtotal}
          discountMinor={order.discountTotal}
          shippingMinor={order.shippingFee}
          totalMinor={order.total}
        />

        <section
          aria-labelledby="timeline-heading"
          className="space-y-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-7"
        >
          <div className="flex items-baseline justify-between gap-2 border-b border-border pb-4">
            <h2 id="timeline-heading" className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground">
              Fulfillment Status
            </h2>
            <Link
              href={trackHref}
              className="inline-flex min-h-[44px] items-center text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground print:hidden"
            >
              Live tracker →
            </Link>
          </div>

          <OrderStatusTimeline
            currentStatus={order.status}
            history={[{ status: "PENDING", createdAt: order.createdAt, note: "Order placed" }]}
          />

          <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-border bg-background p-4 text-xs">
            <Mail size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
            <p className="leading-relaxed text-muted-foreground">
              Bookmark{" "}
              <Link href={trackHref} className="font-medium text-foreground underline underline-offset-4">
                your live order tracker
              </Link>{" "}
              or visit{" "}
              <Link href="/account/orders" className="font-medium text-foreground underline underline-offset-4">
                order history
              </Link>{" "}
              anytime.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
