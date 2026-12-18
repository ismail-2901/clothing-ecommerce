"use client";

import { Search } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { openAdminCommandPalette } from "@/lib/admin/nav";

export function AdminHeaderSearch() {
  return (
    <>
      <button
        type="button"
        onClick={openAdminCommandPalette}
        className="hidden min-h-[44px] w-64 items-center justify-between gap-2 rounded-full border border-border bg-surface px-4 text-sm text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground sm:inline-flex md:w-80 lg:w-96 cursor-pointer"
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <Search size={15} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Search orders, products, customers...</span>
        </span>
        <kbd className="hidden shrink-0 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground lg:inline-flex">
          ⌘K
        </kbd>
      </button>

      <IconButton
        label="Open admin search"
        variant="ghost"
        onClick={openAdminCommandPalette}
        className="sm:hidden"
      >
        <Search size={19} aria-hidden="true" />
      </IconButton>
    </>
  );
}
