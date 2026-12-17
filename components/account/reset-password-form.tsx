"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { PasswordField } from "@/components/account/password-field";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";

function ResetPasswordFormInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!token) {
    return (
      <div className="space-y-4 rounded-[var(--radius-md)] border border-danger/40 bg-background p-6 text-center">
        <AlertCircle
          size={24}
          aria-hidden="true"
          className="mx-auto text-danger"
        />
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-danger">
            Invalid or missing reset token.
          </p>
          <p className="text-sm text-muted-foreground">
            Please request a fresh password reset link.
          </p>
        </div>
        <Button asChild variant="outline" size="md" className="w-full">
          <Link href="/forgot-password">Request new link</Link>
        </Button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="space-y-4 rounded-[var(--radius-md)] border border-success/40 bg-background p-6 text-center">
        <CheckCircle2
          size={24}
          aria-hidden="true"
          className="mx-auto text-success"
        />
        <div className="space-y-1.5">
          <p className="text-base font-semibold text-success">
            Password reset successful
          </p>
          <p className="text-sm text-muted-foreground">
            Your password has been updated. You can now sign in with your new
            password.
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          size="md"
          className="w-full"
          onClick={() => router.push("/login")}
        >
          Sign in
        </Button>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newPassword: password,
          token
        })
      });

      setLoading(false);

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
          error?: string;
        };
        setError(
          data.message ||
            data.error ||
            "Failed to reset password. The link may have expired."
        );
        return;
      }

      toast({
        title: "Password updated",
        description: "You can now sign in with your new password.",
        tone: "success"
      });
      setSuccess(true);
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <PasswordField
        id="reset-password"
        label="New password"
        placeholder="Min. 8 characters"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint="At least 8 characters."
      />

      <PasswordField
        id="reset-password-confirm"
        label="Confirm new password"
        placeholder="Re-enter password"
        autoComplete="new-password"
        required
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
      />

      {error && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-danger/40 bg-background px-4 py-3 text-sm font-medium text-danger"
        >
          {error}
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={loading}
        className="w-full"
      >
        Reset password
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center px-1 font-semibold text-foreground underline underline-offset-4 transition-opacity hover:opacity-80"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      }
    >
      <ResetPasswordFormInner />
    </Suspense>
  );
}
