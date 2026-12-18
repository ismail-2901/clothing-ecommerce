import { storeConfig } from "@/config/store";
import { formatMoney } from "@/lib/utils/money";
import type { PrintableOrder } from "@/components/admin/admin-order-documents";

export function OrderDocumentInvoice({
  order,
  customerName,
  customerEmail,
  customerPhone,
  addressLine,
  orderDate,
  paymentProvider,
  isPaid
}: {
  order: PrintableOrder;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine: string;
  orderDate: string;
  paymentProvider: string;
  isPaid: boolean;
}) {
  return (
    <article
      data-theme="light"
      style={{ colorScheme: "light" }}
      className="mx-auto w-full max-w-[780px] rounded-[var(--radius-md)] border border-border bg-surface p-6 text-foreground shadow-[var(--shadow-sm)] sm:p-10 print:border-0 print:p-0 print:shadow-none"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-display text-[2rem] font-normal uppercase leading-none tracking-[0.16em] text-foreground">
            {storeConfig.name}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {storeConfig.contact.address}
          </p>
          <p className="tabular text-xs text-muted-foreground">
            {storeConfig.contact.email} · {storeConfig.contact.phone}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Tax Invoice
          </p>
          <p className="tabular mt-1 font-mono text-lg font-semibold text-foreground">
            #{order.orderNumber}
          </p>
          <p className="tabular mt-0.5 text-xs text-muted-foreground">{orderDate}</p>
          <span
            className={
              isPaid
                ? "mt-2 inline-flex rounded-full border border-success/30 bg-success/12 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-success"
                : "mt-2 inline-flex rounded-full border border-warning/30 bg-warning/12 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-warning"
            }
          >
            {isPaid ? "Paid" : `${paymentProvider} · Due`}
          </span>
        </div>
      </header>

      <section className="grid gap-6 border-b border-border py-5 text-xs sm:grid-cols-2">
        <div className="space-y-1">
          <p className="font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Billed &amp; Shipped To
          </p>
          <p className="text-sm font-semibold text-foreground">{customerName}</p>
          <p className="text-muted-foreground">{addressLine}</p>
          <p className="tabular text-muted-foreground">{customerPhone}</p>
          <p className="text-muted-foreground">{customerEmail}</p>
        </div>
        <div className="space-y-1 sm:text-right">
          <p className="font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Payment Details
          </p>
          <p className="text-sm font-semibold uppercase text-foreground">
            {paymentProvider}
          </p>
          <p className="text-muted-foreground">Status: {order.paymentStatus}</p>
          {order.payments?.[0]?.providerPaymentId && (
            <p className="tabular font-mono text-muted-foreground">
              Ref: {order.payments[0].providerPaymentId}
            </p>
          )}
        </div>
      </section>

      <table className="mt-5 w-full border-collapse text-xs">
        <thead>
          <tr className="border-b border-border text-left uppercase tracking-[0.1em] text-muted-foreground">
            <th className="py-2.5 pr-3 font-semibold">Item</th>
            <th className="py-2.5 px-2 font-semibold">SKU</th>
            <th className="py-2.5 px-2 text-right font-semibold">Qty</th>
            <th className="py-2.5 px-2 text-right font-semibold">Unit</th>
            <th className="py-2.5 pl-2 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {order.items.map((item) => (
            <tr key={item.id}>
              <td className="py-3 pr-3">
                <p className="font-medium text-foreground">{item.name}</p>
                {(item.color || item.size) && (
                  <p className="text-[11px] text-muted-foreground">
                    {[item.color, item.size].filter(Boolean).join(" / ")}
                  </p>
                )}
              </td>
              <td className="tabular py-3 px-2 font-mono text-[11px] text-muted-foreground">
                {item.sku || "—"}
              </td>
              <td className="tabular py-3 px-2 text-right text-foreground">
                {item.quantity}
              </td>
              <td className="tabular py-3 px-2 text-right text-muted-foreground">
                {formatMoney(item.unitPrice)}
              </td>
              <td className="tabular py-3 pl-2 text-right font-semibold text-foreground">
                {formatMoney(item.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 flex justify-end">
        <dl className="w-full max-w-xs space-y-2 border-t border-border pt-4 text-xs">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular font-medium text-foreground">
              {formatMoney(order.subtotal)}
            </dd>
          </div>
          {order.discountTotal > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Discount</dt>
              <dd className="tabular font-medium text-success">
                -{formatMoney(order.discountTotal)}
              </dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Delivery</dt>
            <dd className="tabular font-medium text-foreground">
              {order.shippingTotal === 0 ? "Free" : formatMoney(order.shippingTotal)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-border pt-2.5 text-sm font-semibold">
            <dt className="text-foreground">Grand Total</dt>
            <dd className="tabular text-foreground">{formatMoney(order.grandTotal)}</dd>
          </div>
        </dl>
      </div>

      <footer className="mt-8 border-t border-border pt-4 text-center text-[11px] text-muted-foreground">
        Thank you for shopping with {storeConfig.name}. Easy returns within 14 days of
        delivery.
      </footer>
    </article>
  );
}
