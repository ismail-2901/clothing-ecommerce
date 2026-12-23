import { storeConfig } from "@/config/store";
import { formatMoney } from "@/lib/utils/money";
import type { PrintableOrder } from "@/components/admin/admin-order-documents";

const COURIER_META = {
  pathao: { title: "Pathao Courier", tag: "Express Parcel" },
  steadfast: { title: "Steadfast Courier", tag: "Nationwide COD" },
  redx: { title: "RedX Logistics", tag: "Doorstep Dispatch" }
} as const;

export function OrderDocumentLabel({
  courier,
  order,
  customerName,
  customerPhone,
  addressLine,
  destinationCity,
  isInsideDhaka,
  isPaid,
  codPayableAmount,
  totalItemCount,
  orderDate
}: {
  courier: "pathao" | "steadfast" | "redx";
  order: PrintableOrder;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  destinationCity: string;
  isInsideDhaka: boolean;
  isPaid: boolean;
  codPayableAmount: number;
  totalItemCount: number;
  orderDate: string;
}) {
  const meta = COURIER_META[courier];

  return (
    <article
      data-theme="light"
      style={{ colorScheme: "light" }}
      className="mx-auto w-full max-w-[440px] rounded-[var(--radius-md)] border-2 border-foreground bg-surface text-foreground shadow-[var(--shadow-sm)] print:shadow-none"
    >
      <header className="flex items-center justify-between border-b-2 border-foreground bg-foreground px-5 py-3.5 text-background">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em]">
            {meta.title}
          </p>
          <p className="text-[11px] opacity-80">{meta.tag}</p>
        </div>
        <div className="text-right">
          <p className="rounded-full border border-background/40 px-2.5 py-0.5 text-[11px] font-semibold uppercase">
            {isInsideDhaka ? "Inside Dhaka" : "Outside Dhaka"}
          </p>
        </div>
      </header>

      <div className="space-y-4 p-5 text-xs">
        <div className="flex items-center justify-between border-b border-dashed border-border-strong pb-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Order Ref
            </p>
            <p className="tabular font-mono text-lg font-semibold text-foreground">
              #{order.orderNumber}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Date
            </p>
            <p className="tabular font-medium text-foreground">{orderDate}</p>
          </div>
        </div>

        <section className="rounded-[var(--radius-sm)] border border-border bg-muted/50 p-3.5 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Deliver To
          </p>
          <p className="text-sm font-semibold text-foreground">{customerName}</p>
          <p className="tabular font-mono text-sm font-semibold text-foreground">
            {customerPhone}
          </p>
          <p className="leading-relaxed text-foreground">{addressLine}</p>
          <p className="text-[11px] font-medium text-muted-foreground">
            Hub / Zone: {destinationCity}
          </p>
        </section>

        <section className="flex items-center justify-between rounded-[var(--radius-sm)] border-2 border-foreground p-3.5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Cash To Collect
            </p>
            <p className="tabular text-xl font-semibold text-foreground">
              {isPaid ? "BDT 0 (Prepaid)" : formatMoney(codPayableAmount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Parcel Qty
            </p>
            <p className="tabular text-lg font-semibold text-foreground">
              {totalItemCount} {totalItemCount === 1 ? "item" : "items"}
            </p>
          </div>
        </section>

        {order.deliveryAddress?.notes && (
          <section className="rounded-[var(--radius-sm)] border border-border px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Delivery Note
            </p>
            <p className="mt-0.5 text-foreground">{order.deliveryAddress.notes}</p>
          </section>
        )}

        <footer className="flex items-end justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
          <div>
            <p className="font-semibold uppercase tracking-[0.12em] text-foreground">
              From: {storeConfig.name}
            </p>
            <p className="tabular">{storeConfig.contact.phone}</p>
          </div>
          <p className="tabular font-mono">{order.id.slice(-8).toUpperCase()}</p>
        </footer>
      </div>
    </article>
  );
}
