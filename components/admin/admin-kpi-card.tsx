import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export type AdminKpiTone = "default" | "accent" | "success" | "warning" | "danger";

export type AdminKpiCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  delta?: string;
  tone?: AdminKpiTone;
  href?: string;
  icon?: ReactNode;
  className?: string;
};

const iconToneClasses: Record<AdminKpiTone, string> = {
  default: "bg-muted text-foreground",
  accent: "bg-accent/12 text-accent",
  success: "bg-success/12 text-success",
  warning: "bg-warning/12 text-warning",
  danger: "bg-danger/12 text-danger"
};

const deltaToneClasses: Record<AdminKpiTone, string> = {
  default: "text-muted-foreground",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger"
};

export function AdminKpiCard({
  label,
  value,
  hint,
  delta,
  tone = "default",
  href,
  icon,
  className
}: AdminKpiCardProps) {
  const cardClasses = cn(
    "group flex flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 transition-[border-color,box-shadow,transform] duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
    href && "hover:border-border-strong hover:shadow-[var(--shadow-sm)]",
    className
  );

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
              iconToneClasses[tone]
            )}
          >
            {icon}
          </span>
        )}
      </div>

      <div className="space-y-1">
        <p className="tabular font-sans text-2xl font-semibold leading-none tracking-[-0.02em] text-foreground sm:text-[1.75rem]">
          {value}
        </p>
        {(delta || hint) && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            {delta && (
              <span className={cn("tabular font-medium", deltaToneClasses[tone])}>
                {delta}
              </span>
            )}
            {hint && <span className="text-muted-foreground">{hint}</span>}
          </p>
        )}
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cardClasses}>
        {content}
      </Link>
    );
  }

  return <div className={cardClasses}>{content}</div>;
}
