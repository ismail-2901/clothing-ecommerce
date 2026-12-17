import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "outline"
  | "default"
  | "muted"
  | "gold";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
};

const variants: Record<BadgeVariant, string> = {
  neutral: "bg-muted text-foreground border border-transparent",
  accent: "bg-accent text-accent-foreground border border-transparent",
  success: "bg-surface text-success border border-success/40",
  warning: "bg-surface text-warning border border-warning/40",
  danger: "bg-surface text-danger border border-danger/40",
  outline: "bg-transparent text-foreground border border-border",
  // Legacy aliases for backward compatibility
  default: "bg-foreground text-background border border-transparent",
  muted: "bg-muted text-foreground border border-transparent",
  gold: "bg-accent text-accent-foreground border border-transparent"
};

export function Badge({
  variant = "neutral",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-[0.04em]",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
