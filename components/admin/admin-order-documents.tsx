"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, FileText, Printer, Truck, X } from "lucide-react";
import { OrderDocumentInvoice } from "@/components/admin/orders/order-document-invoice";
import { OrderDocumentLabel } from "@/components/admin/orders/order-document-label";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

export type PrintableOrder = {
  id: string;
  orderNumber: string;
  createdAt: Date | string;
  status: string;
  paymentStatus: string;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
  user?: { name?: string | null; email?: string | null; phone?: string | null } | null;
  customerSnapshot?: Record<string, unknown> | null;
  deliveryAddress?: {
    name?: string;
    phone?: string;
    line1?: string;
    line2?: string;
    city?: string;
    area?: string;
    postalCode?: string;
    notes?: string;
  } | null;
  items: Array<{
    id: string;
    name: string;
    color?: string | null;
    size?: string | null;
    sku?: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    productSnapshot?: Record<string, unknown> | null;
  }>;
  payments?: Array<{
    provider?: string | null;
    status?: string | null;
    providerPaymentId?: string | null;
  }>;
};

type DocumentTemplate = "invoice" | "pathao" | "steadfast" | "redx";

const TEMPLATES: Array<{ id: DocumentTemplate; label: string; isCourier: boolean }> = [
  { id: "invoice", label: "Invoice", isCourier: false },
  { id: "pathao", label: "Pathao", isCourier: true },
  { id: "steadfast", label: "Steadfast", isCourier: true },
  { id: "redx", label: "RedX", isCourier: true }
];

export function AdminOrderDocuments({
  order,
  onClose,
  defaultTemplate = "invoice",
  isModal = true
}: {
  order: PrintableOrder;
  onClose?: () => void;
  defaultTemplate?: DocumentTemplate;
  isModal?: boolean;
}) {
  const { toast } = useToast();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeTemplate, setActiveTemplate] = useState<DocumentTemplate>(defaultTemplate);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isModal) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, [isModal]);

  const snapshot = (order.customerSnapshot ?? {}) as Record<string, string | undefined>;
  const customerName =
    order.user?.name || snapshot.name || order.deliveryAddress?.name || "Valued Customer";
  const customerEmail =
    order.user?.email || snapshot.email || "support@elarisstore.com";
  const customerPhone =
    order.deliveryAddress?.phone || order.user?.phone || snapshot.phone || "Not provided";
  const address = order.deliveryAddress;
  const addressLine =
    [address?.line1, address?.line2, address?.area, address?.city, address?.postalCode]
      .filter(Boolean)
      .join(", ") || "Address details on file";
  const destinationCity = (address?.city || "Dhaka").trim();
  const isInsideDhaka = destinationCity.toLowerCase().includes("dhaka");
  const paymentProvider = order.payments?.[0]?.provider || "COD";
  const isPaid = order.paymentStatus.toUpperCase() === "PAID";
  const codPayableAmount = isPaid ? 0 : order.grandTotal;
  const orderDate = new Date(order.createdAt).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
  const totalItemCount = order.items.reduce((acc, it) => acc + it.quantity, 0);

  async function copyOrderRef() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("unavailable");
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      toast({ title: "Order reference copied", description: `#${order.orderNumber}`, tone: "success" });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({
        title: "Copy failed",
        description: `Copy manually: #${order.orderNumber}`,
        tone: "danger"
      });
    }
  }

  const content = (
    <div className="flex max-h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-5 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Document templates">
          {TEMPLATES.map((tpl) => {
            const active = activeTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTemplate(tpl.id)}
                className={cn(
                  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {tpl.isCourier ? <Truck size={13} aria-hidden="true" /> : <FileText size={13} aria-hidden="true" />}
                <span>{tpl.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copyOrderRef}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? "Copied" : "Copy Ref"}</span>
          </Button>
          {isModal && (
            <Button asChild variant="outline" size="sm">
              <a
                href={`/admin/orders/${order.id}/print?template=${activeTemplate}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>Print View</span>
              </a>
            </Button>
          )}
          <Button type="button" variant="primary" size="sm" onClick={() => window.print()}>
            <Printer size={14} aria-hidden="true" />
            <span>Print</span>
          </Button>
          {isModal && onClose && (
            <IconButton label="Close document preview" variant="ghost" onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </IconButton>
          )}
        </div>
      </div>

      <div className="overflow-y-auto bg-muted/60 p-4 sm:p-8 print:overflow-visible print:bg-surface print:p-0">
        {activeTemplate === "invoice" ? (
          <OrderDocumentInvoice
            order={order}
            customerName={customerName}
            customerEmail={customerEmail}
            customerPhone={customerPhone}
            addressLine={addressLine}
            orderDate={orderDate}
            paymentProvider={paymentProvider}
            isPaid={isPaid}
          />
        ) : (
          <OrderDocumentLabel
            courier={activeTemplate}
            order={order}
            customerName={customerName}
            customerPhone={customerPhone}
            addressLine={addressLine}
            destinationCity={destinationCity}
            isInsideDhaka={isInsideDhaka}
            isPaid={isPaid}
            codPayableAmount={codPayableAmount}
            totalItemCount={totalItemCount}
            orderDate={orderDate}
          />
        )}
      </div>
    </div>
  );

  if (!isModal) return content;

  return (
    <dialog
      ref={dialogRef}
      aria-label={`Printable documents for order #${order.orderNumber}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose?.();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose?.();
      }}
      className="elaris-dialog glass-strong m-auto max-h-[92dvh] w-[calc(100vw-2rem)] max-w-4xl overflow-hidden rounded-[var(--radius-xl)] p-0 text-foreground print:max-h-none print:w-full print:max-w-none print:rounded-none print:border-0"
    >
      {content}
    </dialog>
  );
}
