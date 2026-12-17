import { AlertTriangle, CheckCircle2, Circle, Clock, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { orderTimeline, type OrderStatus } from "@/features/orders/state-machine";
import {
  formatOrderTimestamp,
  getOrderStatusMeta
} from "@/lib/checkout/order-status";
import { cn } from "@/lib/utils/cn";

export type OrderTimelineEvent = {
  status: string;
  note?: string | null;
  createdAt: Date | string;
};

export type OrderTimelineProps = {
  status: OrderStatus | string;
  history?: OrderTimelineEvent[];
  variant?: "detailed" | "compact";
  className?: string;
};

const RETURN_FLOW: OrderStatus[] = [
  "DELIVERED",
  "RETURN_REQUESTED",
  "RETURNED",
  "REFUNDED"
];

function toIsoString(value: Date | string | undefined): string | undefined {
  if (!value) return undefined;
  return value instanceof Date ? value.toISOString() : value;
}

export function OrderTimeline({
  status,
  history = [],
  variant = "detailed",
  className
}: OrderTimelineProps) {
  const statusMeta = getOrderStatusMeta(status);
  const isReturnFlow =
    status === "RETURN_REQUESTED" ||
    status === "RETURNED" ||
    status === "REFUNDED";
  const isException =
    status === "CANCELLED" || status === "FAILED_DELIVERY";

  const historyByStatus = new Map<string, OrderTimelineEvent>();
  for (const entry of history) {
    historyByStatus.set(entry.status, entry);
  }

  const activeSteps: OrderStatus[] = isReturnFlow ? RETURN_FLOW : orderTimeline;
  const rawIndex = activeSteps.indexOf(status as OrderStatus);

  let highestRecordedIndex = rawIndex;
  if (isException) {
    highestRecordedIndex = 0;
    for (const entry of history) {
      const idx = orderTimeline.indexOf(entry.status as OrderStatus);
      if (idx > highestRecordedIndex) highestRecordedIndex = idx;
    }
  }

  if (variant === "compact") {
    const stepTotal = activeSteps.length;
    const completedSteps = isException
      ? Math.max(1, highestRecordedIndex + 1)
      : Math.max(1, rawIndex + 1);
    const pct = Math.min(100, Math.round((completedSteps / stepTotal) * 100));
    const latestEntry = historyByStatus.get(status);
    const latestTimestamp = formatOrderTimestamp(
      toIsoString(latestEntry?.createdAt)
    );

    const barTone = isException
      ? "bg-danger"
      : status === "DELIVERED"
        ? "bg-success"
        : isReturnFlow
          ? "bg-warning"
          : "bg-accent";

    return (
      <div className={cn("space-y-2", className)}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground">
            {statusMeta.label}
          </span>
          <span className="tabular text-muted-foreground">
            {isException
              ? latestTimestamp ?? statusMeta.description
              : `Step ${completedSteps} of ${stepTotal}`}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`Order progress: ${statusMeta.label}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-[var(--dur-base)]",
              barTone
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {latestEntry?.note || statusMeta.description}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-5", className)}>
      {(isException || isReturnFlow) && (
        <div
          role="status"
          className={cn(
            "flex items-start gap-3 rounded-[var(--radius-md)] border bg-background p-4 text-sm",
            isException ? "border-danger/40" : "border-warning/40"
          )}
        >
          {isException ? (
            <AlertTriangle
              size={18}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-danger"
            />
          ) : (
            <RotateCcw
              size={18}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-warning"
            />
          )}
          <div className="space-y-0.5">
            <p className="font-semibold text-foreground">{statusMeta.label}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {historyByStatus.get(status)?.note || statusMeta.description}
            </p>
            {historyByStatus.get(status)?.createdAt && (
              <p className="tabular pt-0.5 text-xs text-muted-foreground">
                {formatOrderTimestamp(
                  toIsoString(historyByStatus.get(status)?.createdAt)
                )}
              </p>
            )}
          </div>
        </div>
      )}

      <ol
        aria-label="Order fulfillment timeline"
        className="relative space-y-0"
      >
        {activeSteps.map((step, index) => {
          const meta = getOrderStatusMeta(step);
          const entry = historyByStatus.get(step);
          const isFinalSuccess =
            step === "DELIVERED" || step === "REFUNDED";
          const isCompleted = isException
            ? index <= highestRecordedIndex
            : index < rawIndex || (isFinalSuccess && index === rawIndex);
          const isCurrent =
            !isException && index === rawIndex && !isFinalSuccess;
          const timestamp = formatOrderTimestamp(toIsoString(entry?.createdAt));
          const isLast = index === activeSteps.length - 1;

          return (
            <li key={step} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-[15px] top-8 bottom-0 w-px",
                    isCompleted ? "bg-success/50" : "bg-border"
                  )}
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
                {isCompleted ? (
                  <CheckCircle2 size={17} />
                ) : isCurrent ? (
                  <Clock size={15} />
                ) : (
                  <Circle size={14} />
                )}
              </span>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={cn(
                      "text-sm font-semibold",
                      isCompleted || isCurrent
                        ? "text-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    {meta.label}
                  </p>
                  {isCurrent && <Badge variant="accent">Current</Badge>}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {entry?.note || meta.description}
                </p>
                {timestamp && (
                  <p className="tabular mt-1 text-xs text-muted-foreground">
                    {timestamp}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
