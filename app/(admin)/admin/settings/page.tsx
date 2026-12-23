"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, RefreshCw, Save } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminPasswordChangeForm } from "@/components/admin/admin-password-change-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";

const VALID_TABS = new Set(["general", "localization", "payments", "shipping", "security"]);

type StoreSettingsPayload = {
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  freeShippingMin: number;
  insideDhakaFee: number;
  outsideDhakaFee: number;
  payments: {
    bkash: boolean;
    nagad: boolean;
    sslcommerz: boolean;
    cod: boolean;
  };
  security: {
    enforce2FA: boolean;
    sessionTimeoutMins: number;
    ipWhitelisting: boolean;
  };
};

const DEFAULT_SETTINGS: StoreSettingsPayload = {
  storeName: "ELARIS",
  tagline: "More Than Clothing. Wear Your Story.",
  supportEmail: "support@elarisstore.com",
  supportPhone: "+880 1712-345678",
  address: "House 12, Road 4, Gulshan-2, Dhaka-1212, Bangladesh",
  freeShippingMin: 3000,
  insideDhakaFee: 80,
  outsideDhakaFee: 150,
  payments: { bkash: true, nagad: true, sslcommerz: true, cod: true },
  security: { enforce2FA: true, sessionTimeoutMins: 30, ipWhitelisting: true }
};

function mergeSettings(raw: Partial<StoreSettingsPayload>): StoreSettingsPayload {
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    freeShippingMin: Number(raw.freeShippingMin ?? DEFAULT_SETTINGS.freeShippingMin),
    insideDhakaFee: Number(raw.insideDhakaFee ?? DEFAULT_SETTINGS.insideDhakaFee),
    outsideDhakaFee: Number(raw.outsideDhakaFee ?? DEFAULT_SETTINGS.outsideDhakaFee),
    payments: { ...DEFAULT_SETTINGS.payments, ...(raw.payments ?? {}) },
    security: {
      ...DEFAULT_SETTINGS.security,
      ...(raw.security ?? {}),
      sessionTimeoutMins: Number(
        raw.security?.sessionTimeoutMins ?? DEFAULT_SETTINGS.security.sessionTimeoutMins
      )
    }
  };
}

function AdminSettingsInner() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const rawTab = searchParams.get("tab") ?? "general";
  const defaultTab = VALID_TABS.has(rawTab) ? rawTab : "general";

  const [form, setForm] = useState<StoreSettingsPayload>(DEFAULT_SETTINGS);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conflictAt, setConflictAt] = useState<string | null>(null);

  const applySettingsData = useCallback(
    (
      data: {
        settings?: Partial<StoreSettingsPayload>;
        updatedAt?: string;
        error?: string;
      } | null,
      ok: boolean
    ) => {
      if (!ok) {
        setErrorMsg(data?.error ?? "Failed to load store settings.");
        return;
      }
      if (data?.settings) setForm(mergeSettings(data.settings));
      if (data?.updatedAt) setLastUpdatedAt(data.updatedAt);
      setErrorMsg(null);
      setConflictAt(null);
    },
    []
  );

  const loadSettings = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch("/api/admin/settings", { signal });
        const data = (await res.json().catch(() => null)) as {
          settings?: Partial<StoreSettingsPayload>;
          updatedAt?: string;
          error?: string;
        } | null;
        if (signal?.aborted) return;
        applySettingsData(data, res.ok);
      } catch {
        if (!signal?.aborted) setErrorMsg("Network error loading settings.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [applySettingsData]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/settings", { signal: controller.signal })
      .then(async (res) => ({ ok: res.ok, data: await res.json().catch(() => null) }))
      .then(({ ok, data }) => {
        if (!controller.signal.aborted) applySettingsData(data, ok);
      })
      .catch(() => {
        if (!controller.signal.aborted) setErrorMsg("Network error loading settings.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [applySettingsData]);

  async function handleSave(force = false) {
    if (!form.storeName.trim()) return setErrorMsg("Store name cannot be empty.");
    if (form.supportEmail && !form.supportEmail.includes("@")) {
      return setErrorMsg("Enter a valid support email.");
    }
    if (form.insideDhakaFee < 0 || form.outsideDhakaFee < 0 || form.freeShippingMin < 0) {
      return setErrorMsg("Shipping fees and thresholds must be non-negative.");
    }

    setSaving(true);
    setErrorMsg(null);
    setConflictAt(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            ...form,
            storeName: form.storeName.trim(),
            tagline: form.tagline.trim(),
            supportEmail: form.supportEmail.trim(),
            supportPhone: form.supportPhone.trim(),
            address: form.address.trim()
          },
          lastUpdatedAt: lastUpdatedAt ?? undefined,
          force
        })
      });
      const data = (await res.json().catch(() => null)) as {
        conflict?: boolean;
        serverUpdatedAt?: string;
        updatedAt?: string;
        error?: string;
      } | null;

      if (res.status === 409 && data?.conflict) {
        setConflictAt(data.serverUpdatedAt ?? "recently");
        return;
      }
      if (!res.ok) {
        return setErrorMsg(data?.error ?? "Failed to save settings.");
      }
      if (data?.updatedAt) setLastUpdatedAt(data.updatedAt);
      setConflictAt(null);
      setErrorMsg(null);
      toast({ title: "Settings saved", description: "Store configuration updated.", tone: "success" });
    } catch {
      setErrorMsg("Network error saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="Settings"
        description="Configure brand details, shipping zones, payment gateways, and admin security."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={loading || saving}
              onClick={() => {
                setLoading(true);
                void loadSettings();
              }}
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>Reload</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              loading={saving}
              disabled={loading}
              onClick={() => handleSave(false)}
            >
              <Save size={15} aria-hidden="true" />
              <span>Save Settings</span>
            </Button>
          </>
        }
      />

      {errorMsg && (
        <div role="alert" className="flex items-center gap-2 rounded-[var(--radius-md)] border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertTriangle size={16} aria-hidden="true" className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {conflictAt && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          <span>Settings were updated by another admin ({conflictAt}).</span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void loadSettings()}>
              Load Latest
            </Button>
            <Button type="button" variant="danger" size="sm" onClick={() => handleSave(true)}>
              Overwrite
            </Button>
          </div>
        </div>
      )}

      <Tabs
        key={defaultTab}
        defaultId={defaultTab}
        tabs={[
          {
            id: "general",
            label: "General",
            content: (
              <div className="grid gap-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:grid-cols-2 sm:p-6">
                <Input label="Store Name" value={form.storeName} onChange={(e) => setForm((p) => ({ ...p, storeName: e.target.value }))} />
                <Input label="Tagline" value={form.tagline} onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))} />
                <Input label="Support Email" type="email" value={form.supportEmail} onChange={(e) => setForm((p) => ({ ...p, supportEmail: e.target.value }))} />
                <Input label="Support Phone" value={form.supportPhone} onChange={(e) => setForm((p) => ({ ...p, supportPhone: e.target.value }))} />
                <div className="sm:col-span-2">
                  <Input label="Studio Address" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
                </div>
              </div>
            )
          },
          {
            id: "localization",
            label: "Localization",
            content: (
              <div className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm sm:p-6">
                <p className="font-semibold text-foreground">Default Locale &amp; Currency</p>
                <p className="text-muted-foreground">
                  English (en-BD) · Bangladeshi Taka (৳ BDT). Layout structure supports future Bangla localization.
                </p>
              </div>
            )
          },
          {
            id: "shipping",
            label: "Shipping",
            content: (
              <div className="grid gap-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:grid-cols-3 sm:p-6">
                <Input label="Inside Dhaka (BDT)" type="number" min={0} value={form.insideDhakaFee} onChange={(e) => setForm((p) => ({ ...p, insideDhakaFee: Number(e.target.value) || 0 }))} />
                <Input label="Outside Dhaka (BDT)" type="number" min={0} value={form.outsideDhakaFee} onChange={(e) => setForm((p) => ({ ...p, outsideDhakaFee: Number(e.target.value) || 0 }))} />
                <Input label="Free Delivery Threshold (BDT)" type="number" min={0} value={form.freeShippingMin} onChange={(e) => setForm((p) => ({ ...p, freeShippingMin: Number(e.target.value) || 0 }))} />
              </div>
            )
          },
          {
            id: "payments",
            label: "Payments",
            content: (
              <div className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
                <Switch label="Cash on Delivery (COD)" checked={form.payments.cod} onCheckedChange={(v) => setForm((p) => ({ ...p, payments: { ...p.payments, cod: v } }))} />
                <Switch label="bKash" checked={form.payments.bkash} onCheckedChange={(v) => setForm((p) => ({ ...p, payments: { ...p.payments, bkash: v } }))} />
                <Switch label="Nagad" checked={form.payments.nagad} onCheckedChange={(v) => setForm((p) => ({ ...p, payments: { ...p.payments, nagad: v } }))} />
                <Switch label="SSLCommerz (Cards & Mobile Banking)" checked={form.payments.sslcommerz} onCheckedChange={(v) => setForm((p) => ({ ...p, payments: { ...p.payments, sslcommerz: v } }))} />
              </div>
            )
          },
          {
            id: "security",
            label: "Security",
            content: (
              <div className="space-y-6">
                <div className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
                  <Switch label="Enforce 2FA policy metadata" checked={form.security.enforce2FA} onCheckedChange={(v) => setForm((p) => ({ ...p, security: { ...p.security, enforce2FA: v } }))} />
                  <Switch label="IP Whitelisting policy flag" checked={form.security.ipWhitelisting} onCheckedChange={(v) => setForm((p) => ({ ...p, security: { ...p.security, ipWhitelisting: v } }))} />
                  <div className="max-w-xs">
                    <Input label="Session Timeout (minutes)" type="number" min={5} value={form.security.sessionTimeoutMins} onChange={(e) => setForm((p) => ({ ...p, security: { ...p.security, sessionTimeoutMins: Number(e.target.value) || 30 } }))} />
                  </div>
                </div>
                <AdminPasswordChangeForm />
              </div>
            )
          }
        ]}
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="h-40 rounded-[var(--radius-lg)] border border-border bg-surface" />}>
      <AdminSettingsInner />
    </Suspense>
  );
}
