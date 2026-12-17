"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Lock, ShoppingBag } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "@/lib/utils/money";

const CHECKOUT_BREADCRUMBS = [
  { label: "Home", href: "/" },
  { label: "Shopping Bag", href: "/cart" },
  { label: "Checkout" }
];

export function CheckoutHeader({ totalMinor }: { totalMinor?: number }) {
  return (
    <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <Breadcrumbs items={CHECKOUT_BREADCRUMBS} className="text-xs" />
        <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
          Checkout
        </h1>
        {typeof totalMinor === "number" && (
          <p className="text-sm text-muted-foreground">
            Guest-first checkout in four quick steps — total{" "}
            <span className="tabular font-semibold text-foreground">
              {formatMoney(totalMinor)}
            </span>
            .
          </p>
        )}
      </div>
      {typeof totalMinor === "number" && (
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-foreground">
          <Lock size={14} aria-hidden="true" className="text-accent" />
          <span>256-Bit SSL Encrypted</span>
        </div>
      )}
    </header>
  );
}

export function CheckoutLoadingView() {
  return (
    <div className="space-y-8">
      <CheckoutHeader />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Skeleton className="h-72 w-full rounded-[var(--radius-lg)]" />
        <Skeleton className="h-96 w-full rounded-[var(--radius-lg)]" />
      </div>
    </div>
  );
}

export function CheckoutEmptyView() {
  return (
    <div className="space-y-8">
      <CheckoutHeader />
      <EmptyState
        icon={ShoppingBag}
        title="Your shopping bag is empty"
        description="Add garments to your bag before proceeding to checkout."
        action={
          <Button asChild variant="primary" size="lg">
            <Link href="/shop">
              <span>Browse collection</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Button>
        }
        className="py-16"
      />
    </div>
  );
}

export type CheckoutAccordionCardProps = {
  stepNumber: number;
  title: string;
  summary: ReactNode;
  isOpen: boolean;
  isComplete: boolean;
  actionLabel?: string;
  testId: string;
  onToggle: () => void;
  children: ReactNode;
};

export function CheckoutAccordionCard({
  stepNumber,
  title,
  summary,
  isOpen,
  isComplete,
  actionLabel = "Edit",
  testId,
  onToggle,
  children
}: CheckoutAccordionCardProps) {
  const panelId = useId();
  const headingId = `${panelId}-heading`;

  return (
    <section
      aria-labelledby={headingId}
      data-testid={testId}
      className={cn(
        "min-w-0 rounded-[var(--radius-lg)] border bg-surface transition-colors",
        isOpen ? "border-border-strong" : "border-border"
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-[60px] w-full items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            aria-hidden="true"
            className={cn(
              "tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
              isComplete && !isOpen
                ? "bg-success text-accent-foreground"
                : isOpen
                  ? "bg-accent text-accent-foreground"
                  : isComplete
                    ? "bg-success text-accent-foreground"
                    : "bg-muted text-muted-foreground"
            )}
          >
            {isComplete ? <Check size={15} strokeWidth={2.5} /> : stepNumber}
          </span>

          <div className="min-w-0">
            <h2 id={headingId} className="text-base font-semibold text-foreground">
              {title}
            </h2>
            {!isOpen && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{summary}</p>
            )}
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {!isOpen && isComplete ? <span>{actionLabel}</span> : null}
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={cn(
              "transition-transform duration-[var(--dur-fast)]",
              isOpen && "rotate-180 text-foreground"
            )}
          />
        </span>
      </button>

      {isOpen && (
        <div
          id={panelId}
          className="space-y-5 border-t border-border px-5 py-5 sm:px-6 sm:py-6"
        >
          {children}
        </div>
      )}
    </section>
  );
}
