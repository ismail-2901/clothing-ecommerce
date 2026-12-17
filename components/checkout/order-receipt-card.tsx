import Image from "next/image";
import { formatMoney } from "@/lib/utils/money";

export type ReceiptLineItem = {
  id?: string;
  name: string;
  sku?: string;
  color?: string;
  size?: string;
  quantity: number;
  price: number;
  lineTotal?: number;
  image?: string;
};

export type OrderReceiptCardProps = {
  heading?: string;
  placedAt?: string | null;
  paymentLabel: string;
  etaLabel: string;
  recipientName: string;
  recipientPhone?: string;
  destinationLine: string;
  items: ReceiptLineItem[];
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  totalMinor: number;
};

export function OrderReceiptCard({
  heading = "Order Receipt",
  placedAt,
  paymentLabel,
  etaLabel,
  recipientName,
  recipientPhone,
  destinationLine,
  items,
  subtotalMinor,
  discountMinor,
  shippingMinor,
  totalMinor
}: OrderReceiptCardProps) {
  const totalPieces = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <section
      aria-labelledby="receipt-card-heading"
      className="space-y-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
        <h2
          id="receipt-card-heading"
          className="font-display text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground"
        >
          {heading}
        </h2>
        {placedAt && (
          <span className="tabular text-xs text-muted-foreground">{placedAt}</span>
        )}
      </div>

      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Payment Method</dt>
          <dd className="mt-1 font-medium text-foreground">{paymentLabel}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Estimated Delivery</dt>
          <dd className="mt-1 font-medium text-foreground">{etaLabel}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-xs text-muted-foreground">Shipping Destination</dt>
          <dd className="mt-1 leading-relaxed text-foreground">
            <span className="font-medium">{recipientName}</span>
            {recipientPhone ? (
              <span className="tabular text-muted-foreground"> · {recipientPhone}</span>
            ) : null}
            <br />
            {destinationLine}
            <br />
            Bangladesh
          </dd>
        </div>
      </dl>

      {items.length > 0 && (
        <div className="space-y-3 border-t border-border pt-5">
          <h3 className="text-sm font-semibold text-foreground">
            Garments ({totalPieces})
          </h3>
          <ul className="divide-y divide-border">
            {items.map((item, idx) => (
              <li
                key={item.id || `${item.sku || item.name}-${idx}`}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {item.image && (
                    <div className="relative aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-border bg-muted">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover object-top"
                        sizes="48px"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.name}
                    </p>
                    <p className="tabular text-xs text-muted-foreground">
                      {[
                        item.color || "Standard",
                        item.size || "One Size",
                        `Qty ${item.quantity}`
                      ].join(" · ")}
                    </p>
                  </div>
                </div>
                <span className="tabular shrink-0 text-sm font-semibold text-foreground">
                  {formatMoney(item.lineTotal ?? item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal</span>
          <span className="tabular font-medium text-foreground">
            {formatMoney(subtotalMinor)}
          </span>
        </div>
        {discountMinor > 0 && (
          <div className="flex justify-between font-medium text-success">
            <span>Discount</span>
            <span className="tabular">-{formatMoney(discountMinor)}</span>
          </div>
        )}
        <div className="flex justify-between text-muted-foreground">
          <span>Delivery</span>
          <span className="tabular font-medium text-foreground">
            {shippingMinor === 0 ? "Complimentary" : formatMoney(shippingMinor)}
          </span>
        </div>
        <div className="flex items-baseline justify-between border-t border-border pt-3">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Total
          </span>
          <span className="tabular text-xl font-semibold text-foreground">
            {formatMoney(totalMinor)}
          </span>
        </div>
      </div>
    </section>
  );
}
