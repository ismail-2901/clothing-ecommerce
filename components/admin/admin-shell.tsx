"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AdminCommandPalette } from "@/components/admin/admin-command-palette";
import { AdminHeaderSearch } from "@/components/admin/admin-header-search";
import { AdminNotificationBell } from "@/components/admin/admin-notification-bell";
import {
  AdminDesktopSidebar,
  AdminMobileNav,
  type UserInfo
} from "@/components/admin/admin-sidebar";
import { cn } from "@/lib/utils/cn";

export function AdminShell({
  user,
  children
}: {
  user: UserInfo;
  children: ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        return localStorage.getItem("elaris_admin_sidebar_collapsed") === "true";
      } catch {
        return false;
      }
    }
    return false;
  });

  function toggleCollapse() {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("elaris_admin_sidebar_collapsed", String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }

  const initials =
    (user.name || "AD")
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AD";

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground antialiased lg:flex-row">
      <AdminDesktopSidebar
        user={user}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      />

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-[var(--dur-base)] ease-[var(--ease-spring)]",
          isCollapsed ? "lg:pl-[76px]" : "lg:pl-64"
        )}
      >
        <header className="glass sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3 border-x-0 border-t-0 px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <AdminMobileNav user={user} />

            <Link
              href="/admin"
              aria-label="ELARIS Admin Home"
              className="font-display shrink-0 text-[1.625rem] font-normal uppercase leading-none tracking-[0.14em] text-foreground lg:hidden"
            >
              ELARIS
            </Link>

            <AdminHeaderSearch />
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <AdminNotificationBell />

            <Link
              href="/admin/settings?tab=security"
              title="Admin Security & Password Settings"
              className="group flex min-h-[44px] items-center gap-2.5 rounded-full border border-transparent py-1 pl-1 pr-1 transition-colors hover:bg-muted sm:border-l sm:border-border sm:rounded-none sm:rounded-r-full sm:pl-3 sm:pr-2"
            >
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-foreground text-background">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name ?? "Admin"}
                    fill
                    className="object-cover"
                    sizes="36px"
                  />
                ) : (
                  <span className="text-xs font-semibold">{initials}</span>
                )}
              </div>
              <div className="hidden text-left md:block">
                <p className="text-xs font-semibold leading-tight text-foreground group-hover:underline">
                  {user.name ?? "Administrator"}
                </p>
                <p className="text-[11px] leading-tight text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>

      <AdminCommandPalette />
    </div>
  );
}
