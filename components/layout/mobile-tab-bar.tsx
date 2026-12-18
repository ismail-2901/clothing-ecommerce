"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, ShoppingBag, UserRound } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { openCommandPalette } from "@/components/layout/command-palette";
import { cn } from "@/lib/utils/cn";

const emptySubscribe = () => () => {};

export function MobileTabBar() {
  const pathname = usePathname();
  const { itemCount, openDrawer, isDrawerOpen } = useCart();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (pathname.startsWith("/products/") || pathname.startsWith("/checkout")) {
    return null;
  }

  const isHome = pathname === "/";
  const isShop = pathname.startsWith("/shop");
  const isAccount = pathname.startsWith("/account");
  const displayCount = mounted ? itemCount : 0;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={cn(
        "fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] mx-auto max-w-md lg:hidden",
        isDrawerOpen ? "z-30" : "z-50"
      )}
    >
      <div className="glass grid grid-cols-5 items-center rounded-full px-1.5 py-1">
        <Link
          href="/"
          aria-current={isHome ? "page" : undefined}
          className={cn(
            "flex min-h-[48px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] leading-none transition-colors",
            isHome
              ? "bg-muted text-foreground font-semibold"
              : "text-foreground/85 font-medium hover:bg-muted/60 hover:text-foreground"
          )}
        >
          <Home size={18} aria-hidden="true" />
          <span>Home</span>
        </Link>

        <Link
          href="/shop"
          aria-current={isShop ? "page" : undefined}
          className={cn(
            "flex min-h-[48px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] leading-none transition-colors",
            isShop
              ? "bg-muted text-foreground font-semibold"
              : "text-foreground/85 font-medium hover:bg-muted/60 hover:text-foreground"
          )}
        >
          <LayoutGrid size={18} aria-hidden="true" />
          <span>Shop</span>
        </Link>

        <button
          type="button"
          onClick={openCommandPalette}
          className="flex min-h-[48px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] font-medium leading-none text-foreground/85 transition-colors hover:bg-muted/60 hover:text-foreground cursor-pointer"
        >
          <Search size={18} aria-hidden="true" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={openDrawer}
          aria-label={displayCount > 0 ? `Bag (${displayCount} items)` : "Bag"}
          className="relative flex min-h-[48px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] font-medium leading-none text-foreground/85 transition-colors hover:bg-muted/60 hover:text-foreground cursor-pointer"
        >
          <span className="relative inline-flex">
            <ShoppingBag size={18} aria-hidden="true" />
            {displayCount > 0 && (
              <span className="tabular absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
                {displayCount > 99 ? "99+" : displayCount}
              </span>
            )}
          </span>
          <span>Bag</span>
        </button>

        <Link
          href="/account"
          aria-current={isAccount ? "page" : undefined}
          className={cn(
            "flex min-h-[48px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] leading-none transition-colors",
            isAccount
              ? "bg-muted text-foreground font-semibold"
              : "text-foreground/85 font-medium hover:bg-muted/60 hover:text-foreground"
          )}
        >
          <UserRound size={18} aria-hidden="true" />
          <span>Account</span>
        </Link>
      </div>
    </nav>
  );
}
