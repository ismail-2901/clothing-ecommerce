"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { storeConfig } from "@/config/store";

export function Footer() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Subscription failed. Please try again.");
      }
      setSubscribed(true);
      setEmail("");
      toast({
        title: "Welcome to Elaris",
        description: "You are subscribed to seasonal releases and private edits.",
        tone: "success"
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to subscribe. Please try again.";
      setErrorMsg(message);
      toast({
        title: "Subscription unsuccessful",
        description: message,
        tone: "danger"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <footer className="border-t border-border bg-surface pt-14 pb-[calc(6rem+env(safe-area-inset-bottom))] text-foreground lg:pb-12">
      <div className="container-shell space-y-10">
        <div className="grid items-start gap-10 lg:grid-cols-[1.15fr_1.85fr]">
          <div className="space-y-4">
            <div>
              <Link
                href="/"
                className="font-display inline-block text-[1.75rem] leading-none tracking-[0.16em] uppercase text-foreground"
              >
                ELARIS
              </Link>
              <p className="mt-2 text-sm text-muted-foreground">
                More Than Clothing.
              </p>
            </div>

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-sm font-medium text-foreground/85"
            >
              <Link href="/shop" className="inline-flex min-h-[44px] items-center hover:text-foreground">
                Shop
              </Link>
              <Link
                href="/shop?category=women"
                className="inline-flex min-h-[44px] items-center hover:text-foreground"
              >
                Women
              </Link>
              <Link
                href="/shop?category=men"
                className="inline-flex min-h-[44px] items-center hover:text-foreground"
              >
                Men
              </Link>
              <Link
                href="/offers"
                className="inline-flex min-h-[44px] items-center hover:text-foreground"
              >
                Offers
              </Link>
              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center hover:text-foreground"
              >
                About
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center hover:text-foreground"
              >
                Contact
              </Link>
            </nav>
          </div>

          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="w-full max-w-md space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground">
                  Join Our Community
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Be the first to know about new collections and exclusive offers.
                </p>
              </div>

              {subscribed ? (
                <p className="text-sm font-medium text-success" role="status">
                  Thank you for subscribing to ELARIS.
                </p>
              ) : (
                <form
                  onSubmit={handleSubscribe}
                  className="flex flex-col gap-2 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 flex-1">
                    <Input
                      type="email"
                      required
                      aria-label="Email address for newsletter"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      disabled={loading}
                      error={errorMsg || undefined}
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="secondary"
                    size="md"
                    loading={loading}
                    className="h-12 shrink-0 px-6"
                  >
                    {loading ? "Subscribing..." : "Subscribe"}
                  </Button>
                </form>
              )}

              <div className="flex items-center gap-2 pt-1 text-muted-foreground">
                {storeConfig.social.instagram && (
                  <a
                    href={storeConfig.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="Instagram"
                  >
                    <svg
                      className="h-4 w-4 fill-none stroke-current stroke-2"
                      viewBox="0 0 24 24"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </a>
                )}
                {storeConfig.social.facebook && (
                  <a
                    href={storeConfig.social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="Facebook"
                  >
                    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  </a>
                )}
                {storeConfig.social.tiktok && (
                  <a
                    href={storeConfig.social.tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="TikTok"
                  >
                    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.82 4.49 6.3 6.3 0 0 0 1.86-4.49V8.69a8.18 8.18 0 0 0 4.91 1.63V6.87c-.34 0-.67-.06-1-.18z" />
                    </svg>
                  </a>
                )}
                {storeConfig.social.youtube && (
                  <a
                    href={storeConfig.social.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="YouTube"
                  >
                    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33zM9.75 15.02V8.48l5.75 3.27-5.75 3.27z" />
                    </svg>
                  </a>
                )}
              </div>
            </div>

            <div className="hidden border-l border-border pl-6 lg:flex lg:items-center">
              <span className="font-display italic select-none text-[2rem] leading-[1.1] tracking-wide text-foreground/85">
                Wear
                <br />
                Your Story
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p className="tabular">© {new Date().getFullYear()} ELARIS. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/privacy"
              className="inline-flex min-h-[44px] items-center hover:text-foreground hover:underline"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[44px] items-center hover:text-foreground hover:underline"
            >
              Terms of Service
            </Link>
            <Link
              href="/shipping"
              className="inline-flex min-h-[44px] items-center hover:text-foreground hover:underline"
            >
              Shipping &amp; Delivery
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
