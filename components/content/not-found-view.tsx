import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotFoundView() {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex flex-col items-center justify-center gap-4 rounded-[var(--radius-xl)] border border-border bg-surface px-6 py-14 text-center shadow-[var(--shadow-sm)] sm:px-10"
    >
      <div
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-foreground"
      >
        <Compass size={22} />
      </div>

      <p className="tabular text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        Error 404
      </p>

      <h1
        id="not-found-heading"
        className="font-display text-[2.25rem] font-normal leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl"
      >
        Page Not Found
      </h1>

      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        Sorry, we could not find the page or garment you were looking for. It may have
        been moved or retired from our current collection.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button asChild variant="primary" size="md" className="min-h-[45px]">
          <Link href="/shop">
            <span>Continue Shopping</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="md" className="min-h-[45px]">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </section>
  );
}
