"use client";

import { CheckCircle2, Truck } from "lucide-react";
import { storePolicies } from "@/config/store";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "@/lib/utils/money";

const DEFAULT_THRESHOLD_MINOR = storePolicies.shipping.freeThreshold * 100;

export type FreeShippingBarProps = {
  subtotalMinor: number;
  thresholdMinor?: number;
  className?: string;
};

export function FreeShippingBar({
  subtotalMinor,
  thresholdMinor = DEFAULT_THRESHOLD_MINOR,
  className
}: FreeShippingBarProps) {
  const rawThreshold = Number.isFinite(thresholdMinor) ? thresholdMinor : DEFAULT_THRESHOLD_MINOR;
  const rawSubtotal = Number.isFinite(subtotalMinor) ? subtotalMinor : 0;
  const safeThreshold = Math.max(1, Math.round(rawThreshold));
  const clampedSubtotal = Math.max(0, Math.round(rawSubtotal));
  const remainingMinor = Math.max(0, safeThreshold - clampedSubtotal);
  const progressValue = Math.min(clampedSubtotal, safeThreshold);
  const isUnlocked = clampedSubtotal >= safeThreshold;
  const progressPct = isUnlocked
    ? 100
    : Math.min(99, Math.floor((progressValue / safeThreshold) * 100));

  return (
    <div
      data-testid="free-shipping-bar"
      className={cn(
        "space-y-2.5 rounded-[var(--radius-md)] border border-border bg-surface px-4 py-3",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3 text-xs sm:text-sm">
        {isUnlocked ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-success">
            <CheckCircle2 size={15} aria-hidden="true" className="shrink-0" />
            <span>Complimentary delivery unlocked</span>
          </span>
        ) : (
          <span className="leading-snug text-muted-foreground">
            <Truck
              size={15}
              aria-hidden="true"
              className="mr-1.5 inline-block align-text-bottom text-foreground"
            />
            Add{" "}
            <strong className="tabular font-semibold text-foreground">
              {formatMoney(remainingMinor)}
            </strong>{" "}
            more for complimentary delivery
          </span>
        )}
        <span className="tabular shrink-0 text-xs font-medium text-muted-foreground">
          {progressPct}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Complimentary delivery progress"
        aria-valuemin={0}
        aria-valuemax={safeThreshold}
        aria-valuenow={progressValue}
        aria-valuetext={
          isUnlocked
            ? "Complimentary delivery unlocked"
            : `${progressPct}% toward complimentary delivery`
        }
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width,background-color] duration-[var(--dur-slow)] ease-[var(--ease-spring)]",
            isUnlocked ? "bg-success" : "bg-accent"
          )}
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}
