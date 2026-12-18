"use client";

import { useId, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Lock, ShoppingBag } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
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

export function CheckoutRedirectingView() {
  return (
    <div className="space-y-8" data-testid="checkout-redirecting">
      <CheckoutHeader />
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface px-6 py-16 text-center"
      >
        <Spinner size="md" />
        <p className="text-base font-semibold text-foreground">
          Order placed — preparing your confirmation
        </p>
        <p className="text-sm text-muted-foreground">
          Redirecting you to your receipt now…
        </p>
      </div>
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
      <h2 id={headingId} className="m-0 text-base font-semibold text-foreground">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? panelId : undefined}
          onClick={onToggle}
          className="flex min-h-[60px] w-full items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer sm:px-6"
        >
          <span className="flex min-w-0 items-center gap-3.5">
            <span
              aria-hidden="true"
              className={cn(
                "tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                isOpen
                  ? "bg-accent text-accent-foreground"
                  : isComplete
                    ? "bg-success text-accent-foreground"
                    : "bg-muted text-muted-foreground"
              )}
            >
              {isComplete ? <Check size={15} strokeWidth={2.5} /> : stepNumber}
            </span>

            <span className="flex min-w-0 flex-col">
              <span className="text-base font-semibold text-foreground">
                {title}
              </span>
              {!isOpen && (
                <span className="mt-0.5 truncate text-xs font-normal text-muted-foreground">
                  {summary}
                </span>
              )}
            </span>
          </span>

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
      </h2>

      {isOpen && (
        <div
          id={panelId}
          role="region"
          aria-labelledby={headingId}
          className="space-y-5 border-t border-border px-5 py-5 sm:px-6 sm:py-6"
        >
          {children}
        </div>
      )}
    </section>
  );
}
