"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { storeConfig } from "@/config/store";
import { signIn } from "@/lib/auth/client";

export function AdminLockScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password: password.trim()
      });

      setLoading(false);
      if (result.error) {
        setError(
          result.error.message === "Email not verified"
            ? "Your account email is not verified."
            : "Invalid administrator email or password."
        );
        return;
      }

      router.refresh();
    } catch {
      setLoading(false);
      setError("An unexpected network error occurred.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <section
        aria-labelledby="admin-lock-heading"
        className="w-full max-w-[440px] rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-sm)] sm:p-8"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <div
            aria-hidden="true"
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted text-foreground"
          >
            <Lock size={20} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {storeConfig.name} Security
          </p>
          <h1
            id="admin-lock-heading"
            className="font-display mt-2 text-[2rem] font-normal leading-tight tracking-[-0.02em] text-foreground"
          >
            Admin Authorization
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            This console is restricted to authorized personnel. Sign in with your
            administrator credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-5">
          <Input
            id="admin-email"
            type="email"
            label="Administrator Email"
            placeholder="admin@elaris.internal"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <div className="grid gap-1.5">
            <label
              htmlFor="admin-password"
              className="text-sm font-medium text-foreground"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="h-12 w-full rounded-md border border-border-strong bg-surface px-4 pr-12 text-base text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[var(--radius-sm)] border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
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
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{loading ? "Verifying..." : "Sign In as Admin"}</span>
          </Button>

          <div className="pt-1 text-center">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Return to storefront</span>
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}
