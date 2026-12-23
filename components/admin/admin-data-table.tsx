import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type AdminDataTableProps = {
  toolbar?: ReactNode;
  bulkBar?: ReactNode;
  desktopTable: ReactNode;
  mobileCards: ReactNode;
  empty?: ReactNode;
  isEmpty?: boolean;
  pagination?: ReactNode;
  className?: string;
};

export function AdminDataTable({
  toolbar,
  bulkBar,
  desktopTable,
  mobileCards,
  empty,
  isEmpty = false,
  pagination,
  className
}: AdminDataTableProps) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface",
        className
      )}
    >
      {toolbar && (
        <div className="border-b border-border bg-surface px-4 py-3 sm:px-5">
          {toolbar}
        </div>
      )}

      {bulkBar && (
        <div className="glass-subtle sticky top-16 z-20 border-b border-border px-4 py-2.5 sm:px-5">
          {bulkBar}
        </div>
      )}

      {isEmpty && empty ? (
        <div className="p-6 sm:p-10">{empty}</div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">{desktopTable}</div>
          <div className="divide-y divide-border md:hidden">{mobileCards}</div>
        </>
      )}

      {pagination && (
        <div className="border-t border-border bg-surface px-4 py-3 sm:px-5">
          {pagination}
        </div>
      )}
    </section>
  );
}
