"use client";

import "./globals.css";
import { useEffect, type CSSProperties } from "react";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const fallbackFonts = {
    "--font-onest": "system-ui, -apple-system, 'Segoe UI', Roboto",
    "--font-instrument": "Georgia, 'Times New Roman'"
  } as CSSProperties;

  return (
    <html lang="en" style={fallbackFonts}>
      <head>
        <title>Something went wrong | Elaris</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <main className="flex min-h-screen items-center justify-center px-4 py-12">
          <section
            aria-labelledby="global-error-heading"
            className="flex w-full max-w-lg flex-col items-center justify-center gap-4 rounded-[var(--radius-xl)] border border-border bg-surface px-6 py-10 text-center shadow-[var(--shadow-md)] sm:px-10 sm:py-12"
          >
            <div
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger"
            >
              <AlertTriangle size={22} />
            </div>

            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Unexpected Error
            </p>

            <h1
              id="global-error-heading"
              className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-4xl"
            >
              Something went wrong
            </h1>

            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              An unexpected error interrupted your session. Our team has been notified
              automatically.
            </p>

            {error.digest && (
              <div className="tabular w-full rounded-[var(--radius-sm)] border border-border bg-muted px-3.5 py-2 font-mono text-xs text-muted-foreground break-all">
                Error ID: {error.digest}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => reset()}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Try again</span>
              </Button>
              <Button asChild variant="outline" size="md">
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- global-error sits outside root layout/router recovery */}
                <a href="/">Back to Home</a>
              </Button>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
