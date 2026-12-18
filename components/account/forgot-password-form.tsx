"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function ForgotPasswordForm() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const res = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          redirectTo: `${window.location.origin}/reset-password`
        })
      });

      setLoading(false);

      if (!res.ok) {
        setError("Something went wrong. Please try again.");
        return;
      }

      setSent(true);
      toast({
        title: "Reset link sent",
        description: "Check your inbox for password recovery instructions.",
        tone: "success"
      });
    } catch {
      setLoading(false);
      setError("Network error. Please try again.");
    }
  }

  if (sent) {
    return (
      <div className="space-y-4 rounded-[var(--radius-md)] border border-success/40 bg-background p-6 text-center">
        <CheckCircle2
          size={24}
          aria-hidden="true"
          className="mx-auto text-success"
        />
        <div className="space-y-1.5">
          <p className="text-base font-semibold text-foreground">
            Reset link sent
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            If <strong className="font-semibold text-foreground">{email}</strong>{" "}
            is registered, you&apos;ll receive a secure password reset link shortly.
          </p>
        </div>
        <Button asChild variant="outline" size="md" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <Input
        id="forgot-email"
        type="email"
        label="Email"
        placeholder="you@email.com"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        hint="We'll send a password reset link to this address."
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
        Send reset link
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Remember your password?{" "}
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
