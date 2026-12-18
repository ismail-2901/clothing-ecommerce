import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

export type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  editorialBadge: string;
  editorialQuote: string;
  editorialImage: string;
  editorialImageAlt: string;
  highlights?: string[];
  children: ReactNode;
};

export function AuthShell({
  eyebrow,
  title,
  description,
  editorialBadge,
  editorialQuote,
  editorialImage,
  editorialImageAlt,
  highlights,
  children
}: AuthShellProps) {
  return (
    <section
      aria-labelledby="auth-page-heading"
      className="grid min-h-[calc(100vh-140px)] bg-background lg:grid-cols-2"
    >
      {/* Desktop Split Editorial Panel */}
      <div className="hidden flex-col justify-between gap-8 border-r border-border bg-muted/45 p-10 lg:flex xl:p-14">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-lg font-semibold uppercase tracking-[0.22em] text-foreground transition-opacity hover:opacity-80"
          >
            ELARIS
          </Link>
          <Badge variant="outline">{editorialBadge}</Badge>
        </div>

        <div className="space-y-6">
          <p className="font-display text-4xl font-normal leading-[1.08] tracking-[-0.02em] text-foreground xl:text-[2.75rem]">
            &ldquo;{editorialQuote}&rdquo;
          </p>

          {highlights && highlights.length > 0 && (
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface border border-border text-accent"
                  >
                    <Check size={12} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-lg)] border border-border bg-muted">
            <Image
              src={editorialImage}
              alt={editorialImageAlt}
              fill
              className="object-cover object-top"
              sizes="(min-width: 1024px) 44vw, 0px"
              priority
            />
          </div>
        </div>

        <p className="text-xs tracking-[0.06em] text-muted-foreground">
          Dhaka Atelier &middot; Nationwide Delivery &middot; 14-Day Hassle-Free Returns
        </p>
      </div>

      {/* Form Column — Centered Paper Card */}
      <div className="flex items-center justify-center bg-background px-4 py-10 sm:px-8 lg:px-12 xl:px-16">
        <div
          data-testid="auth-card"
          className="w-full max-w-[440px] space-y-6 rounded-[var(--radius-lg)] border border-border bg-surface px-4 py-6 shadow-sm sm:p-8"
        >
          <header className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {eyebrow}
            </p>
            <h1
              id="auth-page-heading"
              className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.35rem]"
            >
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </header>

          {children}
        </div>
      </div>
    </section>
  );
}
