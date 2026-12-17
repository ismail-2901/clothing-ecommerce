"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Heart, Monitor, Moon, Search, ShoppingBag, Sun, UserRound } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { CommandPalette, openCommandPalette } from "@/components/layout/command-palette";
import { buildMegaMenuData, DesktopNav, MegaMenu, type CategoryNavItem, type MegaMenuKey } from "@/components/layout/mega-menu";
import { IconButton } from "@/components/ui/icon-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { applyTheme, getStoredThemePreference, subscribeThemePreference, type ThemePreference } from "@/lib/ui/theme";
import { useScrollDirection } from "@/lib/ui/use-scroll-direction";
import { cn } from "@/lib/utils/cn";

export type { CategoryNavItem };

const THEME_CYCLE: Record<ThemePreference, ThemePreference> = { system: "light", light: "dark", dark: "system" };
const THEME_LABELS: Record<ThemePreference, string> = {
  light: "Theme: Light (switch to Dark)",
  dark: "Theme: Dark (switch to Auto)",
  system: "Theme: Auto (switch to Light)"
};
const emptySubscribe = () => () => {};

function ThemeIcon({ pref }: { pref: ThemePreference }) {
  if (pref === "dark") return <Moon size={18} aria-hidden="true" />;
  if (pref === "light") return <Sun size={18} aria-hidden="true" />;
  return <Monitor size={18} aria-hidden="true" />;
}

export function SiteHeader({ initialCategories }: { initialCategories?: CategoryNavItem[] } = {}) {
  const { itemCount, openDrawer } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { scrolled } = useScrollDirection();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const themePref = useSyncExternalStore<ThemePreference>(subscribeThemePreference, getStoredThemePreference, () => "system");

  const [fetchedCategories, setFetchedCategories] = useState<CategoryNavItem[] | undefined>();
  const [activeMega, setActiveMega] = useState<MegaMenuKey | null>(null);
  const [themePopoverOpen, setThemePopoverOpen] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const themePopoverRef = useRef<HTMLDivElement | null>(null);
  const activeMegaRef = useRef<MegaMenuKey | null>(null);
  const hoverOpenedRef = useRef<{ key: MegaMenuKey; at: number } | null>(null);
  const focusMegaOnOpenRef = useRef(false);
  const megaFirstLinkRef = useRef<HTMLAnchorElement | null>(null);
  const triggerRefs = useRef<Partial<Record<MegaMenuKey, HTMLButtonElement | null>>>({});
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const megaMenuId = "elaris-desktop-mega-menu";

  const setMegaState = useCallback((next: MegaMenuKey | null) => {
    activeMegaRef.current = next;
    setActiveMega(next);
  }, []);

  useEffect(() => {
    if (initialCategories && initialCategories.length > 0) return;
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.categories;
        if (Array.isArray(list) && list.length > 0) setFetchedCategories(list);
      })
      .catch(() => {});
  }, [initialCategories]);

  const categories = initialCategories && initialCategories.length > 0 ? initialCategories : fetchedCategories;
  const menuData = buildMegaMenuData(categories);

  const closeMega = useCallback(
    (restoreTriggerFocus = false) => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      hoverOpenedRef.current = null;
      const previous = activeMegaRef.current;
      if (!previous) return;
      setMegaState(null);
      if (restoreTriggerFocus) triggerRefs.current[previous]?.focus();
    },
    [setMegaState]
  );

  const handleHoverMega = useCallback((key: MegaMenuKey) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    if (activeMegaRef.current !== key) {
      hoverOpenedRef.current = { key, at: Date.now() };
    }
    setMegaState(key);
  }, [setMegaState]);

  const handleOpenMegaFromKeyboard = useCallback((key: MegaMenuKey) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverOpenedRef.current = null;
    if (activeMegaRef.current === key) {
      megaFirstLinkRef.current?.focus();
      return;
    }
    focusMegaOnOpenRef.current = true;
    setMegaState(key);
  }, [setMegaState]);

  useEffect(() => {
    if (!activeMega || !focusMegaOnOpenRef.current) return;
    focusMegaOnOpenRef.current = false;
    megaFirstLinkRef.current?.focus();
  }, [activeMega]);

  const handleLeaveMega = useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      hoverOpenedRef.current = null;
      setMegaState(null);
    }, 180);
  }, [setMegaState]);

  const handleToggleMega = useCallback((key: MegaMenuKey) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    const justHoveredOpen =
      hoverOpenedRef.current?.key === key && Date.now() - hoverOpenedRef.current.at < 500;
    hoverOpenedRef.current = null;
    if (activeMegaRef.current === key && justHoveredOpen) {
      return;
    }
    setMegaState(activeMegaRef.current === key ? null : key);
  }, [setMegaState]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (headerRef.current && !headerRef.current.contains(target)) closeMega(false);
      if (themePopoverRef.current && !themePopoverRef.current.contains(target)) setThemePopoverOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setThemePopoverOpen(false);
        closeMega(true);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeMega]);

  const bagCount = mounted ? itemCount : 0;
  const wishlistCount = mounted ? wishlistItems.length : 0;

  return (
    <>
      <AnnouncementBar />
      <header ref={headerRef} onMouseLeave={handleLeaveMega} className="glass sticky top-0 z-40 border-x-0 border-t-0">
        <div className="container-shell flex h-14 items-center justify-between gap-3 lg:hidden">
          <Link href="/" aria-label="ELARIS Home" className="font-display py-2 text-[1.75rem] leading-none tracking-[0.14em] uppercase text-foreground">
            ELARIS
          </Link>
          <div className="flex items-center gap-1">
            <IconButton label="Open search" variant="ghost" onClick={openCommandPalette}>
              <Search size={20} aria-hidden="true" />
            </IconButton>
            <IconButton label={THEME_LABELS[themePref]} variant="ghost" onClick={() => applyTheme(THEME_CYCLE[themePref])}>
              <ThemeIcon pref={themePref} />
            </IconButton>
          </div>
        </div>

        <div className={cn("container-shell hidden items-center justify-between gap-4 lg:flex transition-[height] duration-[var(--dur-base)] ease-[var(--ease-spring)]", scrolled ? "h-[58px]" : "h-[72px]")}>
          <Link href="/" aria-label="ELARIS Home" className="font-display shrink-0 text-[1.875rem] leading-none tracking-[0.16em] uppercase text-foreground transition-opacity hover:opacity-80">
            ELARIS
          </Link>

          <Suspense fallback={<div className="h-11 w-80" aria-hidden="true" />}>
            <DesktopNav
              activeMega={activeMega}
              megaMenuId={megaMenuId}
              onHoverMega={handleHoverMega}
              onOpenMegaFromKeyboard={handleOpenMegaFromKeyboard}
              onToggleMega={handleToggleMega}
              onLeaveMega={handleLeaveMega}
              triggerRefs={triggerRefs}
            />
          </Suspense>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openCommandPalette}
              className="inline-flex min-h-[44px] w-44 items-center justify-between gap-2 rounded-full border border-border bg-surface/80 px-3.5 text-sm text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground xl:w-56 cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search size={15} aria-hidden="true" />
                <span className="sr-only">Open </span>
                <span>Search</span>
              </span>
              <kbd className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground">⌘K</kbd>
            </button>

            <div ref={themePopoverRef} className="relative">
              <IconButton label="Theme options" aria-expanded={themePopoverOpen} aria-haspopup="dialog" onClick={() => setThemePopoverOpen((v) => !v)}>
                <ThemeIcon pref={themePref} />
              </IconButton>
              {themePopoverOpen && (
                <div role="dialog" aria-label="Theme settings" className="glass-strong absolute right-0 top-full z-50 mt-2 rounded-2xl p-2">
                  <ThemeToggle />
                </div>
              )}
            </div>

            <Link href="/account/wishlist" aria-label={`Wishlist (${wishlistCount} items)`} className="relative inline-flex h-[45px] w-[45px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted">
              <Heart size={18} aria-hidden="true" />
              {wishlistCount > 0 && (
                <span className="tabular absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link href="/account" aria-label="Account" className="inline-flex h-[45px] w-[45px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted">
              <UserRound size={18} aria-hidden="true" />
            </Link>

            <IconButton label={`Bag (${bagCount} items)`} onClick={openDrawer} className="relative">
              <ShoppingBag size={18} aria-hidden="true" />
              {bagCount > 0 && (
                <span className="tabular absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
                  {bagCount > 99 ? "99+" : bagCount}
                </span>
              )}
            </IconButton>
          </div>
        </div>

        <MegaMenu
          id={megaMenuId}
          activeItem={activeMega}
          menuData={menuData}
          firstLinkRef={megaFirstLinkRef}
          onMouseEnter={handleHoverMega}
          onMouseLeave={handleLeaveMega}
          onNavigate={() => closeMega(false)}
          onClose={closeMega}
        />
      </header>
      <CommandPalette />
    </>
  );
}
