"use client";

import { useMemo, useState } from "react";
import { Clock, Mail, Send, ShoppingCart } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export type AbandonedCheckoutItem = {
  id: string;
  cartId: string | null;
  customer: string;
  email: string | null;
  phone: string | null;
  stage: string;
  items: Array<{ name: string; variant?: string; quantity: number }>;
  value: number;
  lastSeen: string;
  lastSeenRaw: string;
  recovered: boolean;
  lastRecoverySentAt: string | null;
  recoveryAttemptsCount: number;
};

export function AdminAbandonedCartsManager({
  checkouts: initialCheckouts,
  channels
}: {
  checkouts: AbandonedCheckoutItem[];
  channels: {
    email: { available: boolean; provider: string };
    sms: { available: boolean; provider: string };
  };
}) {
  const { toast } = useToast();
  const [checkouts, setCheckouts] = useState(initialCheckouts);
  const [searchTerm, setSearchTerm] = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [forceTarget, setForceTarget] = useState<{ item: AbandonedCheckoutItem; reason: string } | null>(null);

  const totalValue = checkouts.reduce((sum, c) => sum + c.value, 0);
  const avgValue = checkouts.length > 0 ? Math.round(totalValue / checkouts.length) : 0;
  const highIntentCount = checkouts.filter(
    (c) => c.stage === "PAYMENT" || c.stage === "REVIEW"
  ).length;

  const filtered = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return checkouts.filter((c) => {
      const okStage = stageFilter === "ALL" || c.stage === stageFilter;
      const okText =
        !needle ||
        c.customer.toLowerCase().includes(needle) ||
        Boolean(c.email?.toLowerCase().includes(needle)) ||
        Boolean(c.phone?.includes(needle));
      return okStage && okText;
    });
  }, [checkouts, searchTerm, stageFilter]);

  async function sendRecovery(item: AbandonedCheckoutItem, force = false) {
    if (!item.email) {
      return toast({ title: "No email on file", description: "Cannot send recovery email.", tone: "danger" });
    }
    if (!channels.email.available) {
      return toast({ title: "Email unavailable", description: "Provider is not configured.", tone: "danger" });
    }

    setSendingId(item.id);
    try {
      const res = await fetch(`/api/admin/abandoned-checkouts/${item.id}/recover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force })
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        canForce?: boolean;
        recipient?: string;
      } | null;

      if (res.status === 409 && data?.canForce) {
        setForceTarget({ item, reason: data.error || "Recovery email was recently sent." });
        return;
      }
      if (!res.ok) {
        return toast({
          title: "Recovery failed",
          description: data?.error ?? "Unable to send recovery email.",
          tone: "danger"
        });
      }

      setForceTarget(null);
      setCheckouts((prev) =>
        prev.map((c) =>
          c.id === item.id
            ? {
                ...c,
                lastRecoverySentAt: new Date().toISOString(),
                recoveryAttemptsCount: c.recoveryAttemptsCount + 1
              }
            : c
        )
      );
      toast({
        title: "Recovery email sent",
        description: `Sent via ${channels.email.provider} to ${data?.recipient ?? item.email}.`,
        tone: "success"
      });
    } catch {
      toast({ title: "Network error", description: "Unable to dispatch recovery email.", tone: "danger" });
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Customers"
        title="Abandoned Carts"
        description={`Email channel: ${channels.email.provider} · SMS: ${channels.sms.available ? channels.sms.provider : "not configured"}.`}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Abandoned Carts" }]}
      />

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <AdminKpiCard label="Total Abandoned" value={checkouts.length} icon={<ShoppingCart size={17} />} />
        <AdminKpiCard label="Recoverable Value" value={formatMoney(totalValue)} delta={`Avg ${formatMoney(avgValue)}`} tone="accent" />
        <AdminKpiCard label="Payment / Review" value={highIntentCount} tone="warning" icon={<Clock size={17} />} />
      </section>

      <AdminDataTable
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Input
                id="abandoned-search"
                aria-label="Search abandoned checkouts"
                placeholder="Search customer, email, or phone…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {["ALL", "CART", "CONTACT", "ADDRESS", "PAYMENT", "REVIEW"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3 text-xs font-semibold cursor-pointer",
                    stageFilter === st
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        }
        isEmpty={filtered.length === 0}
        empty={<EmptyState icon={ShoppingCart} title="No abandoned checkouts" description="Active drop-offs will appear here automatically." />}
        desktopTable={
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Last Active</th>
                <th className="px-4 py-3 text-right">Value</th>
                <th className="px-4 py-3 text-right">Recovery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{item.customer}</p>
                    <p className="text-xs text-muted-foreground">{item.email || item.phone || "Guest"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                      {item.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {item.items[0]?.name} {item.items.length > 1 ? `+${item.items.length - 1}` : ""}
                  </td>
                  <td className="tabular px-4 py-3 text-xs text-muted-foreground">{item.lastSeen}</td>
                  <td className="tabular px-4 py-3 text-right font-semibold text-foreground">{formatMoney(item.value)}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={sendingId === item.id}
                      disabled={!item.email}
                      onClick={() => sendRecovery(item)}
                    >
                      {item.email ? <Send size={13} aria-hidden="true" /> : <Mail size={13} aria-hidden="true" />}
                      <span>{item.recoveryAttemptsCount > 0 ? `Resend (${item.recoveryAttemptsCount})` : "Remind"}</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        mobileCards={
          <>
            {filtered.map((item) => (
              <article key={item.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{item.customer}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.email || item.stage}</p>
                  </div>
                  <p className="tabular shrink-0 text-sm font-semibold text-foreground">{formatMoney(item.value)}</p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-foreground">{item.stage}</span>
                  <Button type="button" variant="outline" size="sm" loading={sendingId === item.id} disabled={!item.email} onClick={() => sendRecovery(item)}>
                    Send Reminder
                  </Button>
                </div>
              </article>
            ))}
          </>
        }
      />

      <Dialog
        open={forceTarget !== null}
        onOpenChange={(open) => {
          if (!open) setForceTarget(null);
        }}
        title="Resend recovery email?"
        description={forceTarget?.reason}
        footer={
          forceTarget && (
            <>
              <Button type="button" variant="outline" size="md" onClick={() => setForceTarget(null)}>
                Cancel
              </Button>
              <Button type="button" variant="primary" size="md" loading={sendingId === forceTarget.item.id} onClick={() => sendRecovery(forceTarget.item, true)}>
                Force Resend
              </Button>
            </>
          )
        }
      >
        <p className="text-sm text-muted-foreground">
          Sending frequent reminders may feel intrusive to shoppers. Confirm if you still want to resend now.
        </p>
      </Dialog>
    </div>
  );
}
