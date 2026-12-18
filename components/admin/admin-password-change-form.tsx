"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

function PasswordInput({
  id,
  label,
  value,
  placeholder,
  minLength,
  onChange
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  minLength?: number;
  onChange: (next: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-12 w-full rounded-md border border-border-strong bg-surface px-4 pr-12 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
        >
          {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

export function AdminPasswordChangeForm() {
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) return setError("Enter your current password.");
    if (newPassword.length < 8) return setError("New password must be at least 8 characters.");
    if (newPassword !== confirmPassword) return setError("Passwords do not match.");
    if (newPassword === currentPassword) {
      return setError("New password must differ from current password.");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        const msg = data?.error ?? "Failed to update password.";
        setError(msg);
        toast({ title: "Password update failed", description: msg, tone: "danger" });
        return;
      }

      const okMsg = "Administrative password updated successfully.";
      setSuccess(okMsg);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "Password changed", description: okMsg, tone: "success" });
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <KeyRound size={17} aria-hidden="true" />
          <span>Change Admin Password</span>
        </h2>
        <p className="text-xs text-muted-foreground">
          Use a strong unique passphrase with at least 8 characters.
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
          <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-success/25 bg-success/12 px-3.5 py-2.5 text-xs text-success">
          <CheckCircle2 size={15} aria-hidden="true" className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
        <PasswordInput
          id="admin-current-password"
          label="Current Password"
          placeholder="Enter current password"
          value={currentPassword}
          onChange={setCurrentPassword}
        />
        <PasswordInput
          id="admin-new-password"
          label="New Password"
          placeholder="Minimum 8 characters"
          minLength={8}
          value={newPassword}
          onChange={setNewPassword}
        />
        <PasswordInput
          id="admin-confirm-password"
          label="Confirm New Password"
          placeholder="Re-enter new password"
          minLength={8}
          value={confirmPassword}
          onChange={setConfirmPassword}
        />
        <Button type="submit" variant="primary" size="md" loading={loading}>
          Update Password
        </Button>
      </form>
    </section>
  );
}
