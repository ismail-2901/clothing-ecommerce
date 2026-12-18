"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { signUp } from "@/lib/auth/client";
import { OtpForm } from "@/components/account/otp-form";
import { PasswordField } from "@/components/account/password-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function RegisterForm() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const result = await signUp.email({
        name: name.trim(),
        email: normalizedEmail,
        password
      });

      if (result.error) {
        setError(
          result.error.message?.includes("already")
            ? "An account with this email already exists."
            : "Something went wrong. Please try again."
        );
        setLoading(false);
        return;
      }

      // Send 6-digit verification code via Brevo-backed route
      const otpRes = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail })
      });

      setLoading(false);

      if (!otpRes.ok) {
        setError(
          "Account created, but we couldn't send the verification code. Try signing in to resend."
        );
        return;
      }

      toast({
        title: "Verification code sent",
        description: `Enter the 6-digit code sent to ${normalizedEmail}.`,
        tone: "success"
      });
      setOtpSent(true);
    } catch {
      setLoading(false);
      setError("An unexpected network error occurred. Please try again.");
    }
  }

  if (otpSent) {
    return (
      <div className="grid gap-5">
        <div className="space-y-1 text-center">
          <p className="text-base font-semibold text-foreground">
            Check your inbox
          </p>
          <p className="text-sm text-muted-foreground">
            Enter the 6-digit code we sent to verify your account.
          </p>
        </div>
        <OtpForm email={email.trim().toLowerCase()} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <Input
        id="register-name"
        label="Full name"
        placeholder="Nadia Rahman"
        autoComplete="name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <Input
        id="register-email"
        type="email"
        label="Email"
        placeholder="you@email.com"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <PasswordField
        id="register-password"
        label="Password"
        placeholder="Min. 8 characters"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint="At least 8 characters."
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
        Create account
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center px-1 font-semibold text-foreground underline underline-offset-4 transition-opacity hover:opacity-80"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
