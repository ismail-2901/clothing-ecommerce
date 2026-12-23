import type { Metadata } from "next";
import Link from "next/link";
import { NotFoundView } from "@/components/content/not-found-view";

export const metadata: Metadata = {
  title: "Page Not Found"
};

export default function GlobalNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="font-display font-normal inline-flex min-h-[44px] items-center px-3 text-[1.875rem] leading-none tracking-[0.16em] uppercase text-foreground transition-opacity hover:opacity-80"
          >
            ELARIS
          </Link>
        </div>
        <NotFoundView />
      </div>
    </main>
  );
}
