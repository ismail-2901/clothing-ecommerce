"use client";

import { useId } from "react";
import { cn } from "@/lib/utils/cn";

export type SwitchProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
};

export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className
}: SwitchProps) {
  const labelId = useId();
  const descId = description ? `${labelId}-desc` : undefined;

  return (
    <div
      className={cn(
        "flex min-h-[44px] items-center justify-between gap-4",
        disabled && "opacity-50",
        className
      )}
    >
      <div className="grid gap-0.5">
        <span id={labelId} className="text-sm font-medium text-foreground">
          {label}
        </span>
        {description && (
          <span id={descId} className="text-xs text-muted-foreground">
            {description}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descId}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative inline-flex h-11 min-w-[52px] shrink-0 items-center justify-center rounded-full cursor-pointer select-none",
          "disabled:cursor-not-allowed"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative inline-flex h-7 w-12 items-center rounded-full border p-0.5",
            "transition-colors duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
            checked
              ? "border-accent bg-accent"
              : "border-border-strong bg-muted"
          )}
        >
          <span
            className={cn(
              "inline-block h-5 w-5 rounded-full shadow-sm",
              "transition-transform duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
              checked
                ? "translate-x-5 bg-accent-foreground"
                : "translate-x-0 bg-surface border border-muted-foreground/50"
            )}
          />
        </span>
      </button>
    </div>
  );
}
