"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, Check, Copy, RefreshCw, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";

type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "STORE_MANAGER" | "SUPPORT_AGENT";
  rawRole: "SUPER_ADMIN" | "ADMIN";
  emailVerified: boolean;
  twoFactor: boolean;
  hasCredential: boolean;
  lastActive: string;
  joinedDate: string;
};

export default function AdminStaffPage() {
  const { toast } = useToast();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [callerRole, setCallerRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"STORE_MANAGER" | "SUPER_ADMIN">("STORE_MANAGER");
  const [invitePassword, setInvitePassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [inviteResult, setInviteResult] = useState<{ email: string; pass: string } | null>(null);
  const [copiedPass, setCopiedPass] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<StaffMember | null>(null);
  const [revoking, setRevoking] = useState(false);

  const applyStaffData = useCallback(
    (
      data: {
        staff?: StaffMember[];
        currentUserId?: string;
        callerRole?: string;
        error?: string;
      } | null,
      ok: boolean
    ) => {
      if (!ok) {
        setErrorMsg(data?.error ?? "Failed to load staff directory.");
        return;
      }
      setStaff(data?.staff ?? []);
      setCurrentUserId(data?.currentUserId ?? null);
      setCallerRole(data?.callerRole ?? null);
      setErrorMsg(null);
    },
    []
  );

  const loadStaff = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch("/api/admin/staff", { signal });
        const data = (await res.json().catch(() => null)) as {
          staff?: StaffMember[];
          currentUserId?: string;
          callerRole?: string;
          error?: string;
        } | null;
        if (signal?.aborted) return;
        applyStaffData(data, res.ok);
      } catch {
        if (!signal?.aborted) setErrorMsg("Network error loading staff.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [applyStaffData]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/staff", { signal: controller.signal })
      .then(async (res) => ({ ok: res.ok, data: await res.json().catch(() => null) }))
      .then(({ ok, data }) => {
        if (!controller.signal.aborted) applyStaffData(data, ok);
      })
      .catch(() => {
        if (!controller.signal.aborted) setErrorMsg("Network error loading staff.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [applyStaffData]);

  const isSuperAdmin = callerRole === "SUPER_ADMIN";
  const filtered = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return staff.filter(
      (s) =>
        !needle ||
        s.name.toLowerCase().includes(needle) ||
        s.email.toLowerCase().includes(needle)
    );
  }, [staff, searchTerm]);

  async function handleInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inviteName.trim(),
          email: inviteEmail.trim(),
          role: inviteRole,
          tempPassword: invitePassword.trim() || undefined
        })
      });
      const data = (await res.json().catch(() => null)) as {
        user?: { email: string; tempPassword: string };
        error?: string;
      } | null;
      if (!res.ok || !data?.user) {
        return toast({
          title: "Provisioning failed",
          description: data?.error ?? "Unable to invite admin.",
          tone: "danger"
        });
      }
      setInviteResult({ email: data.user.email, pass: data.user.tempPassword });
      setInviteName("");
      setInviteEmail("");
      setInvitePassword("");
      setInviteOpen(false);
      toast({ title: "Staff account created", description: data.user.email, tone: "success" });
      void loadStaff();
    } catch {
      toast({ title: "Network error", description: "Unable to invite admin.", tone: "danger" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRoleChange(memberId: string, role: "STORE_MANAGER" | "SUPER_ADMIN") {
    try {
      const res = await fetch(`/api/admin/staff/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role })
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        return toast({ title: "Role update failed", description: data?.error ?? "Denied.", tone: "danger" });
      }
      toast({ title: "Role updated", description: role.replaceAll("_", " "), tone: "success" });
      void loadStaff();
    } catch {
      toast({ title: "Network error", description: "Unable to update role.", tone: "danger" });
    }
  }

  async function confirmRevoke() {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      const res = await fetch(`/api/admin/staff/${revokeTarget.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        return toast({ title: "Revoke failed", description: data?.error ?? "Unable to revoke.", tone: "danger" });
      }
      toast({ title: "Access revoked", description: revokeTarget.email, tone: "success" });
      setRevokeTarget(null);
      void loadStaff();
    } catch {
      toast({ title: "Network error", description: "Unable to revoke access.", tone: "danger" });
    } finally {
      setRevoking(false);
    }
  }

  async function copyTempPassword(pass: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("unavailable");
      await navigator.clipboard.writeText(pass);
      setCopiedPass(true);
      toast({ title: "Temporary password copied", tone: "success" });
      window.setTimeout(() => setCopiedPass(false), 2000);
    } catch {
      toast({ title: "Copy manually", description: pass, tone: "danger" });
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="System"
        title="Staff & Admins"
        description="Role-based access control backed by Better Auth sessions and database roles."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Admins" }]}
        actions={
          <>
            <Button type="button" variant="outline" size="md" onClick={() => { setLoading(true); void loadStaff(); }}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Refresh</span>
            </Button>
            {isSuperAdmin && (
              <Button type="button" variant="primary" size="md" onClick={() => setInviteOpen(true)}>
                <UserPlus size={15} aria-hidden="true" />
                <span>Add Staff</span>
              </Button>
            )}
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <AdminKpiCard label="Total Staff" value={staff.length} icon={<ShieldCheck size={17} />} />
        <AdminKpiCard label="Super Admins" value={staff.filter((s) => s.role === "SUPER_ADMIN").length} tone="accent" />
        <AdminKpiCard label="Store Managers" value={staff.filter((s) => s.role === "STORE_MANAGER").length} />
      </section>

      {errorMsg && (
        <div role="alert" className="flex items-center gap-2 rounded-[var(--radius-md)] border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <AdminDataTable
        toolbar={
          <div className="max-w-xs">
            <Input id="staff-search" aria-label="Search staff" placeholder="Search name or email…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        }
        isEmpty={!loading && filtered.length === 0}
        empty={<EmptyState icon={ShieldCheck} title="No staff accounts found" description="Try clearing your search filter." />}
        desktopTable={
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{m.name} {m.id === currentUserId && "(You)"}</p>
                    <p className="text-xs text-muted-foreground">{m.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    {isSuperAdmin && m.id !== currentUserId ? (
                      <select
                        aria-label={`Role for ${m.name}`}
                        value={m.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "STORE_MANAGER"}
                        onChange={(e) => handleRoleChange(m.id, e.target.value as "STORE_MANAGER" | "SUPER_ADMIN")}
                        className="h-11 rounded-md border border-border-strong bg-surface px-3 text-base text-foreground cursor-pointer"
                      >
                        <option value="STORE_MANAGER">Store Manager</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                      </select>
                    ) : (
                      <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                        {m.role.replaceAll("_", " ")}
                      </span>
                    )}
                  </td>
                  <td className="tabular px-4 py-3 text-xs text-muted-foreground">{m.joinedDate}</td>
                  <td className="px-4 py-3 text-right">
                    {isSuperAdmin && m.id !== currentUserId && (
                      <IconButton label={`Revoke ${m.name}`} variant="ghost" onClick={() => setRevokeTarget(m)} className="text-danger hover:bg-danger/10">
                        <Trash2 size={15} aria-hidden="true" />
                      </IconButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        mobileCards={
          <>
            {filtered.map((m) => (
              <article key={m.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{m.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                  <p className="mt-1 text-[11px] font-medium text-accent">{m.role.replaceAll("_", " ")}</p>
                </div>
                {isSuperAdmin && m.id !== currentUserId && (
                  <IconButton label={`Revoke ${m.name}`} variant="ghost" onClick={() => setRevokeTarget(m)} className="text-danger hover:bg-danger/10">
                    <Trash2 size={15} aria-hidden="true" />
                  </IconButton>
                )}
              </article>
            ))}
          </>
        }
      />

      <Sheet
        open={inviteOpen}
        onOpenChange={(open) => {
          if (!submitting) setInviteOpen(open);
        }}
        side="auto"
        title="Provision Admin Account"
        description="Creates an authorized administrator credential immediately."
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button type="button" variant="outline" size="md" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button type="submit" form="invite-staff-form" variant="primary" size="md" loading={submitting}>Create Account</Button>
          </div>
        }
      >
        <form id="invite-staff-form" onSubmit={handleInvite} className="space-y-4">
          <Input id="staff-name" label="Full Name" required value={inviteName} onChange={(e) => setInviteName(e.target.value)} />
          <Input id="staff-email" label="Email Address" type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
          <Select id="staff-role" label="Role" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as "STORE_MANAGER" | "SUPER_ADMIN")} options={[{ value: "STORE_MANAGER", label: "Store Manager" }, { value: "SUPER_ADMIN", label: "Super Admin" }]} />
          <Input id="staff-temp-password" label="Temporary Password (Optional)" type="password" value={invitePassword} onChange={(e) => setInvitePassword(e.target.value)} placeholder="Auto-generated if blank" />
        </form>
      </Sheet>

      <Dialog
        open={inviteResult !== null}
        onOpenChange={(open) => {
          if (!open) setInviteResult(null);
        }}
        title="Account Provisioned"
        description={inviteResult ? `Share these credentials securely with ${inviteResult.email}.` : undefined}
        footer={<Button type="button" variant="primary" size="md" onClick={() => setInviteResult(null)}>Done</Button>}
      >
        {inviteResult && (
          <div className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border bg-muted/60 p-3 text-xs">
            <span className="font-mono break-all text-foreground">{inviteResult.pass}</span>
            <IconButton label="Copy temporary password" variant="outline" onClick={() => copyTempPassword(inviteResult.pass)}>
              {copiedPass ? <Check size={15} aria-hidden="true" className="text-success" /> : <Copy size={15} aria-hidden="true" />}
            </IconButton>
          </div>
        )}
      </Dialog>

      <Dialog
        open={revokeTarget !== null}
        onOpenChange={(open) => {
          if (!open && !revoking) setRevokeTarget(null);
        }}
        title="Revoke admin access?"
        description={revokeTarget ? `Remove all admin permissions for ${revokeTarget.email}?` : undefined}
        footer={
          <>
            <Button type="button" variant="outline" size="md" disabled={revoking} onClick={() => setRevokeTarget(null)}>Cancel</Button>
            <Button type="button" variant="danger" size="md" loading={revoking} onClick={confirmRevoke}>Revoke Access</Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">Active sessions for this staff member will be terminated.</p>
      </Dialog>
    </div>
  );
}
