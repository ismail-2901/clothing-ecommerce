"use client";

import { useMemo, useState } from "react";
import { Download, Eye, History, ScrollText } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";

export type AuditLogItem = {
  id: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  action: string;
  resource: string;
  resourceId: string | null;
  previous: Record<string, unknown> | null;
  next: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  formattedDate: string;
};

export function AdminAuditLogsManager({
  initialLogs,
  totalLogs,
  adminActionsToday,
  orderStateShifts
}: {
  initialLogs: AuditLogItem[];
  totalLogs: number;
  adminActionsToday: number;
  orderStateShifts: number;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("ALL");
  const [selected, setSelected] = useState<AuditLogItem | null>(null);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return initialLogs.filter((log) => {
      const okText =
        !term ||
        log.actorName.toLowerCase().includes(term) ||
        log.actorEmail.toLowerCase().includes(term) ||
        log.action.toLowerCase().includes(term) ||
        log.resource.toLowerCase().includes(term) ||
        Boolean(log.resourceId?.toLowerCase().includes(term));

      const res = log.resource.toLowerCase();
      const okCat =
        category === "ALL" ||
        (category === "ORDERS" && (res === "order" || log.action.includes("ORDER"))) ||
        (category === "PRODUCTS" && (res === "product" || log.action.includes("PRODUCT"))) ||
        (category === "INVENTORY" && (res === "inventory" || log.action.includes("INVENTORY"))) ||
        (category === "STAFF" && (res === "userrole" || log.action.includes("STAFF"))) ||
        (category === "SETTINGS" && (res === "storesetting" || log.action.includes("SETTING")));
      return okText && okCat;
    });
  }, [initialLogs, searchTerm, category]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="Audit Logs"
        description="Immutable ledger of administrative actions, status shifts, and settings updates."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Audit Logs" }]}
        actions={
          <Button asChild variant="outline" size="md">
            <a href="/api/admin/export/audit-logs" download>
              <Download size={15} aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </Button>
        }
      />

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <AdminKpiCard label="Total Events" value={totalLogs} icon={<ScrollText size={17} />} />
        <AdminKpiCard label="Actions Today" value={adminActionsToday} tone="accent" icon={<History size={17} />} />
        <AdminKpiCard label="Order & Stock Shifts" value={orderStateShifts} />
      </section>

      <AdminDataTable
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Input id="audit-search" aria-label="Search audit logs" placeholder="Search actor, action, or ID…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {["ALL", "ORDERS", "PRODUCTS", "INVENTORY", "STAFF", "SETTINGS"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-3 text-xs font-semibold cursor-pointer",
                    category === cat
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        }
        isEmpty={filtered.length === 0}
        empty={<EmptyState icon={History} title="No matching events" description="Adjust your search or category filter." />}
        desktopTable={
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Resource</th>
                <th className="px-4 py-3 text-right">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-muted/40">
                  <td className="tabular px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{log.formattedDate}</td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium text-foreground">{log.actorName}</p>
                    <p className="text-muted-foreground">{log.actorEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
                      {log.action}
                    </span>
                  </td>
                  <td className="tabular px-4 py-3 font-mono text-xs text-muted-foreground">
                    {log.resource}{log.resourceId ? ` · ${log.resourceId.slice(0, 8)}` : ""}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <IconButton label={`Inspect ${log.action}`} variant="ghost" onClick={() => setSelected(log)}>
                      <Eye size={15} aria-hidden="true" />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        mobileCards={
          <>
            {filtered.map((log) => (
              <article key={log.id} className="flex items-start justify-between gap-2 p-4">
                <div className="min-w-0 space-y-1">
                  <span className="inline-block rounded-full border border-border bg-muted px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                    {log.action}
                  </span>
                  <p className="truncate text-xs font-medium text-foreground">{log.actorName}</p>
                  <p className="tabular text-[11px] text-muted-foreground">{log.formattedDate}</p>
                </div>
                <IconButton label={`Inspect ${log.action}`} variant="ghost" onClick={() => setSelected(log)}>
                  <Eye size={15} aria-hidden="true" />
                </IconButton>
              </article>
            ))}
          </>
        }
      />

      <Sheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        side="auto"
        title={selected?.action ?? "Audit Detail"}
        description={selected ? `${selected.actorName} · ${selected.formattedDate}` : undefined}
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div>
              <p className="font-semibold uppercase tracking-[0.12em] text-muted-foreground">Previous</p>
              <pre className="mt-1 overflow-x-auto rounded-[var(--radius-sm)] border border-border bg-muted/50 p-3 font-mono text-foreground">
                {JSON.stringify(selected.previous, null, 2)}
              </pre>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-[0.12em] text-muted-foreground">Next</p>
              <pre className="mt-1 overflow-x-auto rounded-[var(--radius-sm)] border border-border bg-muted/50 p-3 font-mono text-foreground">
                {JSON.stringify(selected.next, null, 2)}
              </pre>
            </div>
            {selected.metadata && (
              <div>
                <p className="font-semibold uppercase tracking-[0.12em] text-muted-foreground">Metadata</p>
                <pre className="mt-1 overflow-x-auto rounded-[var(--radius-sm)] border border-border bg-muted/50 p-3 font-mono text-foreground">
                  {JSON.stringify(selected.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
