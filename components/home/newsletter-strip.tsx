"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function NewsletterStrip() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !EMAIL_REGEX.test(trimmed)) {
      const msg = "Please enter a valid email address.";
      setErrorMsg(msg);
      toast({
        title: "Invalid email address",
        description: msg,
        tone: "danger"
      });
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed })
      });
      const data = (await res.json().catch(() => null)) as { message?: string; error?: string } | null;

      if (!res.ok) {
        throw new Error(data?.error || "Unable to complete subscription right now.");
      }

      const successMessage =
        data?.message || "Thank you for subscribing to ELARIS updates.";
      setSubscribed(true);
      setEmail("");
      toast({
        title: "Subscribed to Elaris",
        description: successMessage,
        tone: "success"
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to complete subscription right now.";
      setErrorMsg(msg);
      toast({
        title: "Subscription failed",
        description: msg,
        tone: "danger"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="home-newsletter-heading"
      className="border-t border-border bg-background py-12 sm:py-16"
    >
      <div className="container-shell">
        <div className="grid items-center gap-8 rounded-[var(--radius-xl)] border border-border bg-surface p-6 shadow-[var(--shadow-sm)] sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:p-12">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Private Journal
            </p>
            <h2
              id="home-newsletter-heading"
              className="font-display text-[1.75rem] leading-[1.1] tracking-[-0.02em] text-foreground sm:text-4xl"
            >
              Join the Elaris Newsletter
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Receive early invitations to seasonal capsules, limited fabric editions, and member-only offers.
            </p>
          </div>

          <div>
            {subscribed ? (
              <div
                role="status"
                className="flex items-center gap-3 rounded-[var(--radius-md)] border border-success/40 bg-surface px-4 py-3.5 text-sm font-medium text-success"
              >
                <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
                <span>You&apos;re on the list for new arrivals and seasonal offers.</span>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-3 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1">
                  <Input
                    type="email"
                    autoComplete="email"
                    aria-label="Email address for Elaris newsletter"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    disabled={loading}
                    error={errorMsg || undefined}
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={loading}
                  className="h-12 shrink-0 px-7"
                >
                  {loading ? "Subscribing..." : "Subscribe"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
