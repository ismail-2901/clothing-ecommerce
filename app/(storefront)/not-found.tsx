import type { Metadata } from "next";
import { NotFoundView } from "@/components/content/not-found-view";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export const metadata: Metadata = {
  title: "Page Not Found"
};

export default function StorefrontNotFound() {
  return (
    <div className="container-shell max-w-3xl space-y-6 py-10 sm:py-16">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Not Found" }]}
        className="text-xs"
      />
      <NotFoundView />
    </div>
  );
}
