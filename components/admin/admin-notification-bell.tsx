"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  Package,
  ShieldAlert,
  ShoppingBag,
  Star
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type AdminNotificationItem = {
  id: string;
  type: "ORDER" | "STOCK" | "SECURITY" | "REVIEW";
  title: string;
  description: string;
  time: string;
  read: boolean;
  link: string;
  createdAt: string;
};

function NotificationIcon({ type }: { type: AdminNotificationItem["type"] }) {
  const tone =
    type === "ORDER"
      ? "bg-accent/12 text-accent"
      : type === "STOCK"
        ? "bg-warning/12 text-warning"
        : type === "SECURITY"
          ? "bg-danger/12 text-danger"
          : "bg-muted text-foreground";
  const Icon =
    type === "ORDER"
      ? ShoppingBag
      : type === "STOCK"
        ? Package
        : type === "SECURITY"
          ? ShieldAlert
          : type === "REVIEW"
            ? Star
            : Bell;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
        tone
      )}
    >
      <Icon size={15} />
    </span>
  );
}

export function AdminNotificationBell() {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const fetchNotifications = useCallback(async () => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      return;
    }
    try {
      const res = await fetch("/api/admin/notifications");
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as {
        unreadCount?: number;
        notifications?: AdminNotificationItem[];
      } | null;
      if (!data) return;

      const count = typeof data.unreadCount === "number" ? data.unreadCount : 0;
      const list = Array.isArray(data.notifications) ? data.notifications : [];
      setNotifications(list.slice(0, 6));
      setUnreadCount(count);
      window.dispatchEvent(
        new CustomEvent("admin-notification-count", { detail: { unreadCount: count } })
      );
    } catch {
      // Background polling ignores transient errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) await fetchNotifications();
    };
    void load();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") void fetchNotifications();
    }, 30_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") void fetchNotifications();
    };
    const onRefresh = () => {
      void fetchNotifications();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("admin-notifications-refresh", onRefresh);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("admin-notifications-refresh", onRefresh);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    if (!isOpen) return;
    function onOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  async function handleMarkAllRead() {
    setIsMarkingAll(true);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true })
      });
      if (res.ok) {
        setUnreadCount(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        window.dispatchEvent(
          new CustomEvent("admin-notification-count", { detail: { unreadCount: 0 } })
        );
      }
    } finally {
      setIsMarkingAll(false);
    }
  }

  async function handleItemClick(item: AdminNotificationItem) {
    setIsOpen(false);
    if (!item.read) {
      try {
        await fetch("/api/admin/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: item.id })
        });
        const nextCount = Math.max(0, unreadCount - 1);
        setUnreadCount(nextCount);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
        );
        window.dispatchEvent(
          new CustomEvent("admin-notification-count", {
            detail: { unreadCount: nextCount }
          })
        );
      } catch {
        // Proceed with navigation
      }
    }
    router.push(item.link || "/admin/notifications");
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted cursor-pointer"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="tabular absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Admin notifications panel"
          className="glass-strong absolute right-0 top-full z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-[var(--radius-lg)] text-foreground"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
                Notifications
              </h2>
              {unreadCount > 0 && (
                <span className="tabular rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-semibold text-accent">
                  {unreadCount}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={isMarkingAll}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 cursor-pointer"
              >
                <CheckCheck size={13} aria-hidden="true" />
                <span>{isMarkingAll ? "Marking..." : "Mark all"}</span>
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-border overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-success/12 text-success">
                  <CheckCircle2 size={18} aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-foreground">All caught up</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  No new operational alerts right now.
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={cn(
                    "flex w-full items-start gap-3 p-3.5 text-left transition-colors hover:bg-muted/60 cursor-pointer",
                    !item.read && "bg-accent/5"
                  )}
                >
                  <NotificationIcon type={item.type} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "truncate text-xs text-foreground",
                          !item.read ? "font-semibold" : "font-medium"
                        )}
                      >
                        {item.title}
                      </span>
                      {!item.read && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full bg-accent"
                        />
                      )}
                    </span>
                    <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                      {item.description}
                    </span>
                    <span className="tabular mt-1 block text-[11px] text-muted-foreground">
                      {item.time}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-border p-2">
            <Link
              href="/admin/notifications"
              onClick={() => setIsOpen(false)}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[var(--radius-sm)] text-xs font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <span>View all notifications</span>
              <ExternalLink size={13} aria-hidden="true" className="text-muted-foreground" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminNotificationNavBadge() {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const handleCount = (event: Event) => {
      const customEvent = event as CustomEvent<{ unreadCount: number }>;
      if (typeof customEvent.detail?.unreadCount === "number") {
        setUnreadCount(customEvent.detail.unreadCount);
      }
    };
    window.addEventListener("admin-notification-count", handleCount);
    return () => window.removeEventListener("admin-notification-count", handleCount);
  }, []);

  if (unreadCount <= 0) return null;

  return (
    <span className="tabular flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] font-semibold text-accent-foreground">
      {unreadCount > 99 ? "99+" : unreadCount}
    </span>
  );
}
