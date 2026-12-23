"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export type RiskItem = {
  id: string;
  orderId: string;
  orderNumber: string;
  orderTotal: number;
  orderStatus: string;
  orderDate: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  score: number;
  level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  recommendedAction: string;
  summary: string | null;
  reviewedAt: string | null;
  reviewedById: string | null;
  signals: Array<{ id: string; label: string; weight: number }>;
};

export function AdminRiskManager({
  initialAssessments,
  totalAssessed,
  criticalCount,
  highCount,
  mediumCount
}: {
  initialAssessments: RiskItem[];
  totalAssessed: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
}) {
  const { toast } = useToast();
  const [assessments, setAssessments] = useState(initialAssessments);
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [reviewing, setReviewing] = useState<RiskItem | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return assessments.filter((r) => {
      const okLevel = levelFilter === "ALL" || r.level === levelFilter;
      const okText =
        !needle ||
        r.orderNumber.toLowerCase().includes(needle) ||
        r.customerName.toLowerCase().includes(needle) ||
        r.customerEmail.toLowerCase().includes(needle);
      return okLevel && okText;
    });
  }, [assessments, searchTerm, levelFilter]);

  async function submitReview() {
    if (!reviewing) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/risk/${reviewing.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionTaken: reviewing.recommendedAction,
          notes: notes.trim()
        })
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        return toast({ title: "Review failed", description: data?.error ?? "Unable to save review.", tone: "danger" });
      }
      setAssessments((prev) =>
        prev.map((item) =>
          item.id === reviewing.id
            ? { ...item, reviewedAt: new Date().toISOString(), summary: notes.trim() || item.summary }
            : item
        )
      );
      toast({ title: "Risk review recorded", description: `#${reviewing.orderNumber}`, tone: "success" });
      setReviewing(null);
      setNotes("");
    } catch {
      toast({ title: "Network error", description: "Unable to record review.", tone: "danger" });
    } finally {
      setSubmitting(false);
    }
  }

  function badgeClass(level: string) {
    if (level === "CRITICAL" || level === "HIGH") return "border-danger/25 bg-danger/10 text-danger";
    if (level === "MEDIUM") return "border-warning/25 bg-warning/10 text-warning";
    return "border-success/25 bg-success/12 text-success";
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Intelligence"
        title="Risk Center"
        description="Inspect behavioral fraud signals, verify high-risk COD orders, and record manual reviews."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Risk Center" }]}
      />

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard label="Assessed Orders" value={totalAssessed} icon={<ShieldCheck size={17} />} />
        <AdminKpiCard label="Critical" value={criticalCount} tone="danger" icon={<ShieldAlert size={17} />} />
        <AdminKpiCard label="High Risk" value={highCount} tone="warning" icon={<AlertTriangle size={17} />} />
        <AdminKpiCard label="Medium Risk" value={mediumCount} />
      </section>

      <AdminDataTable
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Input
                id="risk-search"
                aria-label="Search risk queue"
                placeholder="Search order # or customer…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3 text-xs font-semibold cursor-pointer",
                    levelFilter === lvl
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        }
        isEmpty={filtered.length === 0}
        empty={<EmptyState icon={ShieldCheck} title="Queue clear" description="No risk assessments match your current filter." />}
        desktopTable={
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Signals</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${item.orderId}`} className="tabular font-mono font-semibold text-foreground hover:text-accent hover:underline">
                      #{item.orderNumber}
                    </Link>
                    <p className="tabular text-xs text-muted-foreground">{formatMoney(item.orderTotal)}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium text-foreground">{item.customerName}</p>
                    <p className="text-muted-foreground">{item.customerPhone || item.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("tabular inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", badgeClass(item.level))}>
                      {item.score} · {item.level}
                    </span>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-muted-foreground">
                    {item.signals.slice(0, 2).map((s) => s.label).join(", ") || "No signals"}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-foreground">
                    {item.recommendedAction.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {item.reviewedAt ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                        <CheckCircle2 size={14} aria-hidden="true" /> Reviewed
                      </span>
                    ) : (
                      <Button type="button" variant="outline" size="sm" onClick={() => { setReviewing(item); setNotes(""); }}>
                        Review
                      </Button>
                    )}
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
                  <div>
                    <Link href={`/admin/orders/${item.orderId}`} className="tabular font-mono text-sm font-semibold text-foreground hover:underline">
                      #{item.orderNumber}
                    </Link>
                    <p className="text-xs text-muted-foreground">{item.customerName} · {formatMoney(item.orderTotal)}</p>
                  </div>
                  <span className={cn("tabular rounded-full border px-2 py-0.5 text-[10px] font-semibold", badgeClass(item.level))}>
                    {item.score} {item.level}
                  </span>
                </div>
                <div className="flex justify-end">
                  {item.reviewedAt ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                      <CheckCircle2 size={14} aria-hidden="true" /> Reviewed
                    </span>
                  ) : (
                    <Button type="button" variant="outline" size="sm" onClick={() => { setReviewing(item); setNotes(""); }}>
                      Record Review
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </>
        }
      />

      <Dialog
        open={reviewing !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setReviewing(null);
        }}
        title={reviewing ? `Review Order #${reviewing.orderNumber}` : "Review risk"}
        description={reviewing ? `Score ${reviewing.score}/100 · Recommended: ${reviewing.recommendedAction}` : undefined}
        footer={
          <>
            <Button type="button" variant="outline" size="md" disabled={submitting} onClick={() => setReviewing(null)}>
              Cancel
            </Button>
            <Button type="button" variant="primary" size="md" loading={submitting} onClick={submitReview}>
              Save Review
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {reviewing && reviewing.signals.length > 0 && (
            <ul className="space-y-1 rounded-[var(--radius-sm)] border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              {reviewing.signals.map((s) => (
                <li key={s.id} className="flex justify-between gap-2">
                  <span>{s.label}</span>
                  <span className="tabular font-mono font-semibold text-foreground">+{s.weight}</span>
                </li>
              ))}
            </ul>
          )}
          <Textarea
            id="risk-review-notes"
            label="Verification Notes"
            rows={3}
            placeholder="e.g. Called buyer and confirmed delivery address."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </Dialog>
    </div>
  );
}
