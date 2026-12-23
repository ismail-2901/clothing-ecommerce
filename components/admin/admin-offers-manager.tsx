"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Plus, Tag, TrendingUp } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  DeleteOfferDialog,
  OfferFormSheet,
  type CouponFormValues
} from "@/components/admin/offers/offer-form-sheet";
import {
  OffersDesktopTable,
  OffersMobileCards
} from "@/components/admin/offers/offers-table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

export type CouponItem = {
  id: string;
  code: string;
  title: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  value: number;
  minSubtotal: number | null;
  usageLimit: number | null;
  usageCount: number;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  endsAt: Date | string | null;
};

const EMPTY_COUPON: CouponFormValues = {
  code: "",
  title: "",
  type: "PERCENTAGE",
  value: "",
  minSubtotal: "",
  usageLimit: "",
  endsAt: "",
  status: "ACTIVE"
};

export function AdminOffersManager({ initialCoupons }: { initialCoupons: CouponItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  const [sheetMode, setSheetMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<CouponFormValues>(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CouponItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const activeCount = initialCoupons.filter((c) => c.status === "ACTIVE").length;
  const totalRedemptions = initialCoupons.reduce((sum, c) => sum + c.usageCount, 0);

  const filteredCoupons = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return initialCoupons.filter((c) => {
      const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
      const matchesText =
        !needle ||
        c.code.toLowerCase().includes(needle) ||
        c.title.toLowerCase().includes(needle);
      return matchesStatus && matchesText;
    });
  }, [initialCoupons, searchTerm, statusFilter]);

  async function handleCopy(code: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("unavailable");
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast({ title: "Code copied", description: code, tone: "success" });
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      toast({ title: "Copy failed", description: `Copy manually: ${code}`, tone: "danger" });
    }
  }

  function openCreate() {
    setFormValues(EMPTY_COUPON);
    setEditingId(null);
    setFormError(null);
    setSheetMode("create");
  }

  function openEdit(c: CouponItem) {
    setFormValues({
      code: c.code,
      title: c.title,
      type: c.type,
      value: c.value,
      minSubtotal: c.minSubtotal ? Math.round(c.minSubtotal / 100) : "",
      usageLimit: c.usageLimit ?? "",
      endsAt: c.endsAt ? new Date(c.endsAt).toISOString().slice(0, 10) : "",
      status: c.status === "ACTIVE" ? "ACTIVE" : "INACTIVE"
    });
    setEditingId(c.id);
    setFormError(null);
    setSheetMode("edit");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const isEdit = sheetMode === "edit" && editingId;
      const res = await fetch(
        isEdit ? `/api/admin/offers/${editingId}` : "/api/admin/offers",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isEdit
              ? {
                  title: formValues.title.trim(),
                  status: formValues.status,
                  minSubtotal: formValues.minSubtotal !== "" ? Number(formValues.minSubtotal) : null,
                  usageLimit: formValues.usageLimit !== "" ? Number(formValues.usageLimit) : null,
                  endsAt: formValues.endsAt || null
                }
              : {
                  code: formValues.code.trim().toUpperCase(),
                  title: formValues.title.trim(),
                  type: formValues.type,
                  value: formValues.type === "FREE_SHIPPING" ? 0 : Number(formValues.value) || 0,
                  minSubtotal: formValues.minSubtotal !== "" ? Number(formValues.minSubtotal) : undefined,
                  usageLimit: formValues.usageLimit !== "" ? Number(formValues.usageLimit) : undefined,
                  endsAt: formValues.endsAt || undefined
                }
          )
        }
      );
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) return setFormError(data?.error ?? "Unable to save coupon.");

      setSheetMode(null);
      toast({
        title: isEdit ? "Coupon updated" : "Coupon created",
        description: formValues.code,
        tone: "success"
      });
      router.refresh();
    } catch {
      setFormError("Network error while saving coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(coupon: CouponItem) {
    setTogglingId(coupon.id);
    const nextStatus = coupon.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      const res = await fetch(`/api/admin/offers/${coupon.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });
      if (!res.ok) {
        return toast({ title: "Status update failed", description: coupon.code, tone: "danger" });
      }
      toast({ title: "Status updated", description: `${coupon.code} → ${nextStatus}`, tone: "success" });
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Unable to toggle status.", tone: "danger" });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/offers/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) {
        return toast({ title: "Delete failed", description: deleting.code, tone: "danger" });
      }
      toast({ title: "Coupon deleted", description: deleting.code, tone: "success" });
      setDeleting(null);
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Unable to delete coupon.", tone: "danger" });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Commerce"
        title="Offers & Coupons"
        description="Manage live promotional codes with server-authoritative checkout validation."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Offers" }]}
        actions={
          <Button type="button" variant="primary" size="md" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" />
            <span>New Coupon</span>
          </Button>
        }
      />

      <section aria-label="Coupon metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <AdminKpiCard label="Total Codes" value={initialCoupons.length} icon={<Tag size={17} />} />
        <AdminKpiCard label="Active Now" value={activeCount} tone="success" icon={<Megaphone size={17} />} />
        <AdminKpiCard label="Redemptions" value={totalRedemptions} tone="accent" icon={<TrendingUp size={17} />} />
      </section>

      <AdminDataTable
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Input
                id="offer-search"
                aria-label="Search coupons"
                placeholder="Search code or title…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(["ALL", "ACTIVE", "INACTIVE"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "inline-flex min-h-[44px] items-center rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                    statusFilter === st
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
        isEmpty={filteredCoupons.length === 0}
        empty={
          <EmptyState
            icon={Megaphone}
            title="No offers found"
            description="Create a promotional code or adjust your filters."
            action={
              <Button type="button" variant="primary" size="md" onClick={openCreate}>
                New Coupon
              </Button>
            }
          />
        }
        desktopTable={
          <OffersDesktopTable
            coupons={filteredCoupons}
            copiedCode={copiedCode}
            togglingId={togglingId}
            onCopy={handleCopy}
            onToggle={handleToggle}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        }
        mobileCards={
          <OffersMobileCards
            coupons={filteredCoupons}
            onCopy={handleCopy}
            onToggle={handleToggle}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        }
      />

      <OfferFormSheet
        open={sheetMode !== null}
        mode={sheetMode ?? "create"}
        values={formValues}
        saving={saving}
        error={formError}
        onOpenChange={(open) => {
          if (!open) setSheetMode(null);
        }}
        onChange={(patch) => setFormValues((prev) => ({ ...prev, ...patch }))}
        onSubmit={handleSubmit}
      />

      <DeleteOfferDialog
        code={deleting?.code ?? null}
        deleting={isDeleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
