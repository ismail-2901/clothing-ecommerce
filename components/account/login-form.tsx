"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth/client";
import { PasswordField } from "@/components/account/password-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { getSafeCallbackUrl } from "@/lib/utils/url";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    // BUG-14 fix: signIn.email() can throw on network errors. Always reset loading in catch.
    try {
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password
      });

      setLoading(false);

      if (result.error) {
        setError(
          result.error.message === "Email not verified"
            ? "Your email isn't verified yet. Visit the register page to request a fresh code."
            : "Invalid email or password."
        );
        return;
      }

      try {
        await fetch("/api/cart/merge", { method: "POST" });
      } catch {
        // Ignore transient guest-cart merge network failures
      }

      toast({
        title: "Welcome back",
        description: "Signed in to your Elaris account.",
        tone: "success"
      });

      const rawCallback = searchParams.get("callbackUrl") ?? searchParams.get("next");
      router.push(getSafeCallbackUrl(rawCallback, "/account"));
      router.refresh();
    } catch {
      setLoading(false);
      setError("An unexpected network error occurred. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <Input
        id="login-email"
        type="email"
        label="Email"
        placeholder="you@email.com"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <PasswordField
        id="login-password"
        label="Password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        labelAction={
          <Link
            href="/forgot-password"
            className="inline-flex min-h-[44px] items-center px-1 text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Forgot password?
          </Link>
        }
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
        Sign in
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        No account yet?{" "}
        <Link
          href="/register"
          className="inline-flex min-h-[44px] items-center px-1 font-semibold text-foreground underline underline-offset-4 transition-opacity hover:opacity-80"
        >
          Create one
        </Link>
      </p>
    </form>
  );
}
