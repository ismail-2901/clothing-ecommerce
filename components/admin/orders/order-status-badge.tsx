import { ORDER_STATUS_LABELS, type OrderStatus } from "@/features/orders/state-machine";
import { cn } from "@/lib/utils/cn";

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "border-border bg-muted text-foreground",
  accent: "border-accent/25 bg-accent/12 text-accent",
  success: "border-success/25 bg-success/12 text-success",
  warning: "border-warning/25 bg-warning/12 text-warning",
  danger: "border-danger/25 bg-danger/12 text-danger"
};

function getOrderStatusTone(status: string): BadgeTone {
  switch (status.toUpperCase()) {
    case "DELIVERED":
      return "success";
    case "CANCELLED":
    case "FAILED_DELIVERY":
      return "danger";
    case "PENDING":
    case "RETURN_REQUESTED":
      return "warning";
    case "CONFIRMED":
    case "PROCESSING":
    case "PACKED":
    case "SHIPPED":
    case "OUT_FOR_DELIVERY":
      return "accent";
    default:
      return "neutral";
  }
}

export function OrderStatusBadge({
  status,
  className
}: {
  status: string;
  className?: string;
}) {
  const key = status.toUpperCase() as OrderStatus;
  const label = ORDER_STATUS_LABELS[key] ?? status.replaceAll("_", " ");
  const tone = getOrderStatusTone(key);

  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        toneClasses[tone],
        className
      )}
    >
      {label}
    </span>
  );
}

export function PaymentMethodBadge({
  method,
  status,
  className
}: {
  method: string;
  status?: string;
  className?: string;
}) {
  const upper = method.toUpperCase();
  const isPaid = status?.toUpperCase() === "PAID";
  const tone: BadgeTone = isPaid
    ? "success"
    : upper === "COD"
      ? "neutral"
      : "accent";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em]",
        toneClasses[tone],
        className
      )}
    >
      {upper}
    </span>
  );
}
