"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from "lucide-react";
import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { AdminNotificationNavBadge } from "@/components/admin/admin-notification-bell";
import { IconButton } from "@/components/ui/icon-button";
import { ADMIN_NAV_GROUPS } from "@/lib/admin/nav";
import { cn } from "@/lib/utils/cn";

export const navGroups = ADMIN_NAV_GROUPS;

export type UserInfo = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

function getInitials(name?: string | null, email?: string | null): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (email && email.trim()) return email.slice(0, 2).toUpperCase();
  return "AD";
}

function SidebarInner({
  user,
  onNavClick,
  isMobileDrawer = false,
  isCollapsed = false,
  onToggleCollapse
}: {
  user: UserInfo;
  onNavClick?: () => void;
  isMobileDrawer?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-full flex-col justify-between pb-3">
      <div className="space-y-5">
        {!isMobileDrawer && (
          <div
            className={cn(
              "flex items-center border-b border-border pb-3",
              isCollapsed ? "flex-col gap-2" : "justify-between px-1"
            )}
          >
            {isCollapsed ? (
              <Link
                href="/admin"
                onClick={onNavClick}
                aria-label="ELARIS Admin"
                title="ELARIS Admin"
                className="font-display flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] bg-foreground text-[1.75rem] font-normal leading-none text-background transition-opacity hover:opacity-90"
              >
                E
              </Link>
            ) : (
              <div className="min-w-0">
                <Link
                  href="/admin"
                  onClick={onNavClick}
                  className="font-display block text-[1.75rem] font-normal uppercase leading-none tracking-[0.14em] text-foreground transition-opacity hover:opacity-80"
                >
                  ELARIS
                </Link>
                <p className="pt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Admin Console
                </p>
              </div>
            )}

            {onToggleCollapse && (
              <IconButton
                label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                variant="ghost"
                onClick={onToggleCollapse}
                className="hidden lg:inline-flex"
              >
                {isCollapsed ? (
                  <PanelLeftOpen size={17} aria-hidden="true" />
                ) : (
                  <PanelLeftClose size={17} aria-hidden="true" />
                )}
              </IconButton>
            )}
          </div>
        )}

        <div className="space-y-4">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              {!isCollapsed ? (
                <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {group.label}
                </p>
              ) : (
                <div className="mx-2 my-2 border-t border-border" aria-hidden="true" />
              )}

              <nav aria-label={group.label} className="space-y-0.5">
                {group.items.map(({ label, icon: Icon, href }) => {
                  const isActive =
                    href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(href);

                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onNavClick}
                      title={isCollapsed ? label : undefined}
                      aria-label={isCollapsed ? label : undefined}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative flex min-h-[44px] items-center rounded-[var(--radius-sm)] transition-colors duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
                        isCollapsed
                          ? "mx-auto w-11 justify-center"
                          : "justify-between px-3 text-sm font-medium",
                        isActive
                          ? "bg-foreground text-background shadow-[var(--shadow-sm)]"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "flex min-w-0 items-center",
                          isCollapsed ? "justify-center" : "gap-3"
                        )}
                      >
                        <Icon size={17} aria-hidden="true" className="shrink-0" />
                        {!isCollapsed && <span className="truncate">{label}</span>}
                      </span>

                      {href === "/admin/notifications" &&
                        (isCollapsed ? (
                          <span
                            aria-hidden="true"
                            className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent ring-2 ring-surface"
                          />
                        ) : (
                          <AdminNotificationNavBadge />
                        ))}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-3 border-t border-border pt-3">
        {isCollapsed ? (
          <div className="flex flex-col items-center gap-1">
            <Link
              href="/"
              onClick={onNavClick}
              title="Visit Storefront"
              aria-label="Visit Storefront"
              className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <AdminLogoutButton compact />
          </div>
        ) : (
          <div className="space-y-1">
            <Link
              href="/"
              onClick={onNavClick}
              className="flex min-h-[44px] items-center gap-2 rounded-[var(--radius-sm)] px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowUpRight size={16} aria-hidden="true" />
              <span>Visit Storefront</span>
            </Link>
            <AdminLogoutButton />
          </div>
        )}

        <div
          title={`${user.name ?? "Administrator"} (${user.email ?? "admin@elaris.internal"})`}
          className={cn(
            "flex items-center border-t border-border pt-3",
            isCollapsed ? "justify-center" : "gap-2.5 px-2"
          )}
        >
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-foreground text-background">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name ?? "Admin"}
                fill
                className="object-cover"
                sizes="32px"
              />
            ) : (
              <span className="text-[11px] font-semibold">
                {getInitials(user.name, user.email)}
              </span>
            )}
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.name ?? "Admin"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminDesktopSidebar({
  user,
  isCollapsed = false,
  onToggleCollapse
}: {
  user: UserInfo;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  return (
    <aside
      aria-label="Admin sidebar"
      className={cn(
        "glass fixed inset-y-0 left-0 z-50 hidden overflow-y-auto border-y-0 border-l-0 transition-[width] duration-[var(--dur-base)] ease-[var(--ease-spring)] lg:flex lg:flex-col",
        isCollapsed ? "w-[76px] p-3" : "w-64 p-4"
      )}
    >
      <SidebarInner
        user={user}
        isCollapsed={isCollapsed}
        onToggleCollapse={onToggleCollapse}
      />
    </aside>
  );
}

export function AdminMobileNav({ user }: { user: UserInfo }) {
  const [open, setOpen] = useState(false);
  const [mounted] = useState(() => typeof window !== "undefined");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const closeDrawer = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => closeRef.current?.focus(), 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeDrawer();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeDrawer]);

  const drawerContent = (
    <div
      data-theme="light"
      style={{ colorScheme: "light" }}
      aria-hidden={!open}
      className={cn(
        "fixed inset-0 z-[9999] lg:hidden transition-[visibility] duration-[var(--dur-base)]",
        open ? "visible pointer-events-auto" : "invisible pointer-events-none"
      )}
    >
      <div
        aria-hidden="true"
        onClick={closeDrawer}
        className={cn(
          "fixed inset-0 bg-foreground/40 transition-opacity duration-[var(--dur-base)]",
          open ? "opacity-100" : "opacity-0"
        )}
      />

      <aside
        id="admin-mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Admin navigation"
        className={cn(
          "glass-strong fixed inset-y-0 left-0 z-[10000] h-[100dvh] w-72 max-w-[85vw] overflow-y-auto overscroll-contain border-y-0 border-l-0 p-4 text-foreground transition-transform duration-[var(--dur-base)] ease-[var(--ease-spring)] sm:w-80",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <div>
            <span className="font-display block text-[1.75rem] font-normal uppercase leading-none tracking-[0.14em] text-foreground">
              ELARIS
            </span>
            <span className="pt-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Admin Console
            </span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={closeDrawer}
            aria-label="Close navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-muted cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <SidebarInner
          user={user}
          onNavClick={() => setOpen(false)}
          isMobileDrawer
        />
      </aside>
    </div>
  );

  return (
    <>
      <button
        ref={triggerRef}
        id="admin-mobile-nav-trigger"
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        aria-controls={open ? "admin-mobile-drawer" : undefined}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted lg:hidden cursor-pointer"
      >
        <Menu size={20} aria-hidden="true" />
      </button>

      {mounted && createPortal(drawerContent, document.body)}
    </>
  );
}
