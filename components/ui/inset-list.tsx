import Link from "next/link";
import { type ReactNode } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type InsetListProps = {
  title?: string;
  children: ReactNode;
  className?: string;
};

export function InsetList({ title, children, className }: InsetListProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {title && (
        <h3 className="px-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {title}
        </h3>
      )}
      <div className="overflow-hidden rounded-lg border border-border bg-surface divide-y divide-border">
        {children}
      </div>
    </div>
  );
}

export type InsetListItemProps = {
  href?: string;
  icon?: LucideIcon;
  label: string;
  value?: string;
  onClick?: () => void;
  className?: string;
};

export function InsetListItem({
  href,
  icon: Icon,
  label,
  value,
  onClick,
  className
}: InsetListItemProps) {
  const interactive = Boolean(href || onClick);

  const inner = (
    <>
      <span className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-muted text-foreground"
          >
            <Icon size={16} />
          </span>
        )}
        <span className="truncate text-sm font-medium text-foreground">
          {label}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
        {value && <span className="tabular">{value}</span>}
        {interactive && (
          <ChevronRight size={16} aria-hidden="true" className="text-muted-foreground" />
        )}
      </span>
    </>
  );

  const baseClass = cn(
    "flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-[var(--dur-fast)]",
    interactive && "cursor-pointer hover:bg-muted/60 active:bg-muted",
    className
  );

  if (href) {
    return (
      <Link href={href} className={baseClass}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {inner}
      </button>
    );
  }

  return <div className={baseClass}>{inner}</div>;
}
