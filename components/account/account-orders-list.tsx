import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { OrderTimeline } from "@/components/account/order-timeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Price } from "@/components/ui/price";
import { getOrderStatusMeta } from "@/lib/checkout/order-status";

export type AccountOrderSummary = {
  id: string;
  orderNumber: string;
  status: string;
  grandTotal: number;
  createdAt: Date;
  items: Array<{
    id: string;
    quantity: number;
    productSnapshot: unknown;
  }>;
  history: Array<{
    newStatus: string;
    note?: string | null;
    createdAt: Date;
  }>;
};

export function AccountOrdersList({ orders }: { orders: AccountOrderSummary[] }) {
  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No orders yet"
        description="Once you place an order, you can track fulfillment milestones and download receipts here."
        action={
          <Button asChild variant="primary" size="md">
            <Link href="/shop">
              <span>Explore collection</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const statusMeta = getOrderStatusMeta(order.status);
        const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
        const thumbnails = order.items
          .slice(0, 3)
          .map((item) => {
            const snap = item.productSnapshot as { image?: string } | null;
            return snap?.image ?? null;
          })
          .filter((src): src is string => Boolean(src));
        const extraCount = Math.max(0, itemCount - thumbnails.length);
        const placedDate = order.createdAt.toLocaleDateString("en-BD", {
          day: "numeric",
          month: "short",
          year: "numeric"
        });

        return (
          <article
            key={order.id}
            className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div className="space-y-0.5">
                <p className="tabular text-base font-semibold text-foreground">
                  Order #{order.orderNumber}
                </p>
                <p className="tabular text-xs text-muted-foreground">
                  Placed {placedDate} &middot; {itemCount}{" "}
                  {itemCount === 1 ? "piece" : "pieces"}
                </p>
              </div>
              <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
            </div>

            <div className="grid items-center gap-5 md:grid-cols-[auto_1fr]">
              <div className="flex items-center gap-2">
                {thumbnails.length > 0 ? (
                  thumbnails.map((src, idx) => (
                    <div
                      key={`${order.id}-img-${idx}`}
                      className="relative h-16 w-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-border bg-muted"
                    >
                      <Image
                        src={src}
                        alt="Ordered garment"
                        fill
                        className="object-cover"
                        sizes="48px"
                        unoptimized={src.startsWith("/")}
                      />
                    </div>
                  ))
                ) : (
                  <div className="tabular flex h-16 w-12 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-muted text-xs font-medium text-muted-foreground">
                    {itemCount}x
                  </div>
                )}
                {extraCount > 0 && thumbnails.length > 0 && (
                  <div className="tabular flex h-16 w-12 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border bg-muted text-xs font-semibold text-muted-foreground">
                    +{extraCount}
                  </div>
                )}
              </div>

              <OrderTimeline
                status={order.status}
                history={order.history.map((h) => ({
                  status: h.newStatus,
                  note: h.note,
                  createdAt: h.createdAt
                }))}
                variant="compact"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Total</p>
                <Price amountMinor={order.grandTotal} size="md" />
              </div>
              <Button asChild variant="outline" size="md">
                <Link href={`/account/orders/${order.id}`}>
                  <span>View details</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
