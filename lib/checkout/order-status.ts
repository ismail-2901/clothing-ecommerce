import type { BadgeVariant } from "@/components/ui/badge";
import type { OrderStatus } from "@/features/orders/state-machine";

export type TimelineHistoryEntry = {
  status: string;
  note?: string | null;
  createdAt: string;
};

const STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; badgeVariant: BadgeVariant }
> = {
  PENDING: {
    label: "Order Placed",
    description: "Order received and queued for confirmation.",
    badgeVariant: "warning"
  },
  CONFIRMED: {
    label: "Confirmed",
    description: "Verified by our Dhaka fulfillment team.",
    badgeVariant: "accent"
  },
  PROCESSING: {
    label: "Preparing",
    description: "Garments selected and inspected for quality.",
    badgeVariant: "accent"
  },
  PACKED: {
    label: "Packed",
    description: "Sealed in Elaris protective packaging for handover.",
    badgeVariant: "accent"
  },
  SHIPPED: {
    label: "Shipped",
    description: "Dispatched with our nationwide courier partner.",
    badgeVariant: "accent"
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    description: "Courier is on the way to your destination.",
    badgeVariant: "accent"
  },
  DELIVERED: {
    label: "Delivered",
    description: "Parcel delivered and signed for.",
    badgeVariant: "success"
  },
  CANCELLED: {
    label: "Cancelled",
    description: "This order was cancelled.",
    badgeVariant: "danger"
  },
  RETURN_REQUESTED: {
    label: "Return Requested",
    description: "A return or exchange request has been logged.",
    badgeVariant: "warning"
  },
  RETURNED: {
    label: "Returned",
    description: "Returned garments received at our studio.",
    badgeVariant: "neutral"
  },
  REFUNDED: {
    label: "Refunded",
    description: "Refund has been processed.",
    badgeVariant: "neutral"
  },
  FAILED_DELIVERY: {
    label: "Delivery Attempt Failed",
    description: "Courier could not complete delivery — support will reach out.",
    badgeVariant: "danger"
  }
};

export function getOrderStatusMeta(status: string) {
  return (
    STATUS_META[status as OrderStatus] ?? {
      label: status.replaceAll("_", " "),
      description: "Status updated.",
      badgeVariant: "neutral" as BadgeVariant
    }
  );
}

export function formatOrderTimestamp(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
