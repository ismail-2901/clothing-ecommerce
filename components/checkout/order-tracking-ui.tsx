"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Circle, Clock, Copy, Printer, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { orderTimeline, type OrderStatus } from "@/features/orders/state-machine";
import {
  formatOrderTimestamp,
  getOrderStatusMeta,
  type TimelineHistoryEntry
} from "@/lib/checkout/order-status";
import { cn } from "@/lib/utils/cn";

export function CopyOrderNumberButton({ orderNumber, className }: { orderNumber: string; className?: string }) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(orderNumber);
    } catch {
      const area = document.createElement("textarea");
      area.value = orderNumber;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCopied(true);
    toast({ title: "Order number copied", description: orderNumber, tone: "success" });
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      aria-label={`Copy order number ${orderNumber}`}
      data-testid="copy-order-number-btn"
      className={cn("min-h-[44px] px-3.5 print:hidden", className)}
    >
      {copied ? (
        <>
          <Check size={15} aria-hidden="true" className="text-success" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy size={15} aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </Button>
  );
}

export function PrintReceiptButton({ className }: { className?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="md"
      onClick={() => window.print()}
      data-testid="print-receipt-btn"
      className={cn("print:hidden", className)}
    >
      <Printer size={15} aria-hidden="true" />
      <span>Print receipt</span>
    </Button>
  );
}

export function OrderStatusTimeline({
  currentStatus,
  history = []
}: {
  currentStatus: string;
  history?: TimelineHistoryEntry[];
}) {
  const timelineIndex = orderTimeline.indexOf(currentStatus as OrderStatus);
  const isTerminalException = timelineIndex === -1;
  const statusMeta = getOrderStatusMeta(currentStatus);

  const historyByStatus = new Map<string, TimelineHistoryEntry>();
  for (const entry of history) historyByStatus.set(entry.status, entry);

  let highestRecordedIndex = timelineIndex;
  if (isTerminalException) {
    for (const entry of history) {
      const idx = orderTimeline.indexOf(entry.status as OrderStatus);
      if (idx > highestRecordedIndex) highestRecordedIndex = idx;
    }
  }

  return (
    <div className="space-y-4">
      {isTerminalException && (
        <div role="status" className="flex items-start gap-3 rounded-[var(--radius-md)] border border-border bg-muted/60 p-4 text-sm">
          <AlertTriangle size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-warning" />
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">{statusMeta.label}</p>
            <p className="text-xs text-muted-foreground">
              {historyByStatus.get(currentStatus)?.note || statusMeta.description}
            </p>
          </div>
        </div>
      )}

      <ol className="relative space-y-0" aria-label="Order fulfillment timeline">
        {orderTimeline.map((step, index) => {
          const meta = getOrderStatusMeta(step);
          const entry = historyByStatus.get(step);
          const isCompleted = !isTerminalException
            ? index < timelineIndex || (step === "DELIVERED" && timelineIndex === index)
            : index <= highestRecordedIndex;
          const isCurrent = !isTerminalException && index === timelineIndex && step !== "DELIVERED";
          const timestamp = formatOrderTimestamp(entry?.createdAt);
          const isLast = index === orderTimeline.length - 1;

          return (
            <li key={step} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={cn("absolute left-[15px] top-8 bottom-0 w-px", isCompleted ? "bg-success/50" : "bg-border")}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                  isCompleted
                    ? "border-success/40 bg-surface text-success"
                    : isCurrent
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-surface text-muted-foreground"
                )}
              >
                {isCompleted ? <CheckCircle2 size={17} /> : isCurrent ? <Clock size={15} /> : <Circle size={14} />}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={cn("text-sm font-semibold", isCompleted || isCurrent ? "text-foreground" : "text-muted-foreground")}>
                    {meta.label}
                  </p>
                  {isCurrent && <Badge variant="accent">Current</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{entry?.note || meta.description}</p>
                {timestamp && <p className="tabular mt-1 text-[11px] font-medium text-muted-foreground">{timestamp}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function OrderTrackLookupForm({ initialValue = "" }: { initialValue?: string }) {
  const router = useRouter();
  const inputId = useId();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = new FormData(event.currentTarget).get("orderNumber");
    const cleaned = typeof raw === "string" ? raw.trim() : "";
    if (!cleaned) {
      setError("Please enter your order number (e.g. ATC-20261217-1042).");
      return;
    }
    setError(null);
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <Input
            id={inputId}
            name="orderNumber"
            label="Order number"
            type="text"
            defaultValue={initialValue}
            onChange={() => {
              if (error) setError(null);
            }}
            placeholder="e.g. ATC-20261217-1042"
            error={error ?? undefined}
            autoComplete="off"
          />
        </div>
        <Button type="submit" variant="primary" size="md" className="h-12 shrink-0 sm:mt-[26px]">
          <Search size={16} aria-hidden="true" />
          <span>Track order</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
