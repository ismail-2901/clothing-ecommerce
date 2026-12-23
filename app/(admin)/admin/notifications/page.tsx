"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bell, Check, CheckCheck, RefreshCw, ShieldAlert, ShoppingBag, Star, Trash2 } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils/cn";

type NotificationItem = {
  id: string;
  type: "ORDER" | "STOCK" | "SECURITY" | "REVIEW";
  title: string;
  description: string;
  time: string;
  read: boolean;
  link: string;
};

function getMeta(type: NotificationItem["type"]) {
  if (type === "ORDER") return { icon: ShoppingBag, cls: "bg-accent/12 text-accent" };
  if (type === "STOCK") return { icon: AlertTriangle, cls: "bg-warning/12 text-warning" };
  if (type === "SECURITY") return { icon: ShieldAlert, cls: "bg-danger/12 text-danger" };
  return { icon: Star, cls: "bg-muted text-foreground" };
}

export default function AdminNotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch("/api/admin/notifications", { signal });
      if (!res.ok) return;
      const data = (await res.json().catch(() => null)) as { notifications?: NotificationItem[] } | null;
      if (!signal?.aborted && Array.isArray(data?.notifications)) {
        setItems(data.notifications);
      }
    } catch {
      // ignore abort/transient errors
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/notifications", { signal: controller.signal })
      .then((res) => (res.ok ? res.json().catch(() => null) : null))
      .then((data: { notifications?: NotificationItem[] } | null) => {
        if (!controller.signal.aborted && Array.isArray(data?.notifications)) {
          setItems(data.notifications);
        }
      })
      .catch(() => {
        // ignore abort/transient errors
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 15_000);
    return () => {
      controller.abort();
      window.clearInterval(id);
    };
  }, [load]);

  async function markAllRead() {
    setActionError(null);
    const prev = items;
    setItems((curr) => curr.map((n) => ({ ...n, read: true })));
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true })
      });
      if (!res.ok) throw new Error("Failed");
      window.dispatchEvent(new CustomEvent("admin-notifications-refresh"));
    } catch {
      setItems(prev);
      setActionError("Could not mark all notifications as read. Please retry.");
    }
  }

  async function markRead(id: string) {
    setActionError(null);
    const prev = items;
    setItems((curr) => curr.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (!res.ok) throw new Error("Failed");
      window.dispatchEvent(new CustomEvent("admin-notifications-refresh"));
    } catch {
      setItems(prev);
      setActionError("Could not mark notification as read. Please retry.");
    }
  }

  async function removeItem(id: string) {
    setActionError(null);
    const prev = items;
    setItems((curr) => curr.filter((n) => n.id !== id));
    try {
      const res = await fetch(`/api/admin/notifications?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      window.dispatchEvent(new CustomEvent("admin-notifications-refresh"));
    } catch {
      setItems(prev);
      setActionError("Could not remove notification. Please retry.");
    }
  }

  const unreadCount = items.filter((n) => !n.read).length;
  const filtered = filter === "ALL" ? items : items.filter((n) => n.type === filter);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="Notifications"
        description={unreadCount > 0 ? `${unreadCount} unread operational alert(s).` : "All caught up."}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Notifications" }]}
        actions={
          <>
            <Button type="button" variant="outline" size="md" onClick={() => void load()}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Refresh</span>
            </Button>
            {unreadCount > 0 && (
              <Button type="button" variant="primary" size="md" onClick={markAllRead}>
                <CheckCheck size={15} aria-hidden="true" />
                <span>Mark All Read</span>
              </Button>
            )}
          </>
        }
      />

      {actionError && (
        <div role="alert" className="rounded-[var(--radius-md)] border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {["ALL", "ORDER", "STOCK", "SECURITY", "REVIEW"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3.5 text-xs font-semibold cursor-pointer",
              filter === tab
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {!loading && filtered.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="Order, stock, and security events will appear here." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {filtered.map((item) => {
            const { icon: Icon, cls } = getMeta(item.type);
            return (
              <li
                key={item.id}
                className={cn("flex flex-wrap items-start justify-between gap-3 p-4 sm:px-5", !item.read && "bg-accent/5")}
              >
                <Link href={item.link || "/admin"} onClick={() => !item.read && void markRead(item.id)} className="flex min-w-0 flex-1 items-start gap-3">
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", cls)}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <p className={cn("text-sm text-foreground", !item.read ? "font-semibold" : "font-medium")}>
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    <p className="tabular text-[11px] text-muted-foreground">{item.time}</p>
                  </div>
                </Link>
                <div className="flex items-center gap-1">
                  {!item.read && (
                    <IconButton label="Mark as read" variant="ghost" onClick={() => void markRead(item.id)}>
                      <Check size={15} aria-hidden="true" />
                    </IconButton>
                  )}
                  <IconButton label="Delete notification" variant="ghost" onClick={() => void removeItem(item.id)} className="text-danger hover:bg-danger/10">
                    <Trash2 size={15} aria-hidden="true" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
