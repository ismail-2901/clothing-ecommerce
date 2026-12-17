"use client";

import { type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
};

export function Chip({
  selected = false,
  type = "button",
  className,
  children,
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-[44px] min-w-[48px] items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-medium cursor-pointer select-none",
        "transition-[background-color,color,border-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
        "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        selected
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-surface text-foreground hover:bg-muted",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
