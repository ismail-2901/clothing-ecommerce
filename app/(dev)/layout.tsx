import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToastProvider } from "@/components/ui/toast";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Design System Styleguide",
  robots: {
    index: false,
    follow: false
  }
};

export default function DevLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ENABLE_STYLEGUIDE !== "1"
  ) {
    notFound();
  }

  return (
    <ToastProvider>
      <div className="min-h-screen bg-background text-foreground">{children}</div>
    </ToastProvider>
  );
}
