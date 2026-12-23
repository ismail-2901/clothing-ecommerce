"use client";

import { Input } from "@/components/ui/input";
import { storeConfig } from "@/config/store";

export function ProductEditorSeo({
  name,
  slug,
  description,
  onSlugChange
}: {
  name: string;
  slug: string;
  description: string;
  onSlugChange: (val: string) => void;
}) {
  const previewTitle = name.trim() || "Product Title";
  const previewSlug = slug.trim() || "product-slug";
  const previewDesc =
    description.trim().slice(0, 155) ||
    "Crafted in small batches with natural fibres and enduring tailoring.";

  return (
    <div className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
      <Input
        id="product-slug"
        label="URL Slug"
        required
        placeholder="handloom-ivory-linen-shirt"
        hint={`Live route: /products/${previewSlug}`}
        value={slug}
        onChange={(e) => onSlugChange(e.target.value)}
      />

      <div className="space-y-1.5 rounded-[var(--radius-md)] border border-border bg-muted/40 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Search Preview
        </p>
        <p className="text-xs text-success break-all">
          {storeConfig.url}/products/{previewSlug}
        </p>
        <p className="text-base font-medium text-foreground">
          {previewTitle} | {storeConfig.name}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">{previewDesc}</p>
      </div>
    </div>
  );
}
