"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { storePolicies } from "@/config/store";

const ANNOUNCEMENTS = [
  {
    text: `${storePolicies.shipping.freeDeliveryText} · Easy returns within ${storePolicies.returns.days} days`,
    tag: "Complimentary Delivery"
  },
  {
    text: "New Season '25 Live · Minimalist Architecture & Breathable Textiles",
    tag: "New Capsule"
  },
  {
    text: "Cash On Delivery & Fast Nationwide Dispatch Across Bangladesh",
    tag: "Direct to Door"
  }
];

export function AnnouncementBar() {
  const [current, setCurrent] = useState(0);

  const prevAnnouncement = useCallback(() => {
    setCurrent((c) => (c === 0 ? ANNOUNCEMENTS.length - 1 : c - 1));
  }, []);

  const nextAnnouncement = useCallback(() => {
    setCurrent((c) => (c === ANNOUNCEMENTS.length - 1 ? 0 : c + 1));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const timer = setInterval(() => {
      setCurrent((c) => (c === ANNOUNCEMENTS.length - 1 ? 0 : c + 1));
    }, 6000);

    return () => clearInterval(timer);
  }, []);

  const active = ANNOUNCEMENTS[current];

  return (
    <div
      role="region"
      aria-label="Store announcements"
      className="relative z-40 border-b border-border/30 bg-foreground text-background transition-colors dark:border-border dark:bg-muted dark:text-foreground"
    >
      <div className="container-shell flex min-h-11 items-center justify-between gap-3 text-xs">
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1 sm:justify-start">
          <button
            type="button"
            onClick={prevAnnouncement}
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-background/75 transition-colors hover:bg-background/10 hover:text-background dark:text-foreground/75 dark:hover:bg-foreground/10 dark:hover:text-foreground sm:inline-flex cursor-pointer"
            aria-label="Previous announcement"
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>

          <div className="flex min-w-0 items-center gap-2 overflow-hidden px-1">
            <span className="hidden lg:inline-flex shrink-0 items-center gap-1 rounded-full border border-background/25 bg-background/10 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-background dark:border-border-strong dark:bg-surface dark:text-foreground">
              <Sparkles size={10} aria-hidden="true" />
              {active.tag}
            </span>
            <p className="truncate text-center text-[11px] font-medium uppercase tracking-[0.08em] text-background/90 dark:text-foreground/90 sm:text-left">
              {active.text}
            </p>
          </div>

          <button
            type="button"
            onClick={nextAnnouncement}
            className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-background/75 transition-colors hover:bg-background/10 hover:text-background dark:text-foreground/75 dark:hover:bg-foreground/10 dark:hover:text-foreground sm:inline-flex cursor-pointer"
            aria-label="Next announcement"
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="hidden shrink-0 items-center gap-4 text-[11px] font-medium uppercase tracking-[0.1em] text-background/85 dark:text-foreground/85 md:flex">
          <Link
            href="/account/orders"
            className="inline-flex min-h-[44px] items-center transition-colors hover:text-background dark:hover:text-foreground"
          >
            Track Order
          </Link>
          <span className="text-background/35 dark:text-foreground/35" aria-hidden="true">
            |
          </span>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] items-center transition-colors hover:text-background dark:hover:text-foreground"
          >
            Client Services
          </Link>
        </div>
      </div>
    </div>
  );
}
