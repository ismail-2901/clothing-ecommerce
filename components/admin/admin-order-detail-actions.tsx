"use client";

import { useState } from "react";
import { Check, Copy, FileText, Truck } from "lucide-react";
import {
  AdminOrderDocuments,
  type PrintableOrder
} from "@/components/admin/admin-order-documents";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function AdminOrderDetailActions({ order }: { order: PrintableOrder }) {
  const { toast } = useToast();
  const [activeModal, setActiveModal] = useState<
    "invoice" | "pathao" | "steadfast" | "redx" | null
  >(null);
  const [copied, setCopied] = useState(false);

  async function copyOrderId() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("unavailable");
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      toast({
        title: "Order ID copied",
        description: `#${order.orderNumber}`,
        tone: "success"
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({
        title: "Copy failed",
        description: `Copy manually: #${order.orderNumber}`,
        tone: "danger"
      });
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="md" onClick={copyOrderId}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          <span>{copied ? "Copied" : "Copy ID"}</span>
        </Button>
        <Button type="button" variant="outline" size="md" onClick={() => setActiveModal("invoice")}>
          <FileText size={15} aria-hidden="true" />
          <span>Invoice</span>
        </Button>
        <Button type="button" variant="primary" size="md" onClick={() => setActiveModal("pathao")}>
          <Truck size={15} aria-hidden="true" />
          <span>Courier Label</span>
        </Button>
      </div>

      {activeModal && (
        <AdminOrderDocuments
          order={order}
          defaultTemplate={activeModal}
          onClose={() => setActiveModal(null)}
        />
      )}
    </>
  );
}
