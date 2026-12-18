import { describe, expect, it } from "vitest";
import type { CatalogProduct, CatalogVariant } from "@/features/catalog/data";
import {
  getAvailableSizes,
  getCardBadges,
  getCardColors,
  getSwatchColor,
  pickDefaultVariant,
  resolveQuickAddVariant,
  resolveVariantForSelection,
  selectQuickAddColor
} from "@/lib/ui/product-card";

function makeVariant(overrides: Partial<CatalogVariant> = {}): CatalogVariant {
  return {
    id: "var-1",
    sku: "SKU-1",
    color: "Black",
    size: "M",
    price: 250000,
    stock: 6,
    ...overrides
  };
}

function makeProduct(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return {
    id: "prod-1",
    name: "Tailored Linen Shirt",
    slug: "tailored-linen-shirt",
    category: "Shirts",
    categorySlug: "men-shirt",
    collection: "Essentials",
    description: "Breathable linen shirt.",
    material: "100% Linen",
    care: "Cold wash.",
    tags: ["linen"],
    images: [{ src: "/elaris-men.jpg", alt: "Tailored Linen Shirt" }],
    variants: [makeVariant()],
    ...overrides
  };
}

describe("product card helpers", () => {
  it("computes Sale %, New, Low stock (1..4), and Sold out badges capped at 2", () => {
    const saleAndLowStock = makeProduct({
      tags: ["new-arrival"],
      variants: [
        makeVariant({ id: "v1", size: "S", price: 180000, compareAtPrice: 240000, stock: 2 }),
        makeVariant({ id: "v2", size: "M", price: 180000, compareAtPrice: 240000, stock: 1 })
      ]
    });
    expect(getCardBadges(saleAndLowStock)).toEqual([
      { label: "-25%", variant: "accent" },
      { label: "Low stock", variant: "warning" }
    ]);

    const newOnly = makeProduct({
      collection: "New Season",
      variants: [makeVariant({ stock: 10 })]
    });
    expect(getCardBadges(newOnly)).toEqual([{ label: "New", variant: "neutral" }]);

    const soldOut = makeProduct({
      tags: ["new"],
      variants: [makeVariant({ stock: 0 }), makeVariant({ id: "v2", size: "L", stock: 0 })]
    });
    expect(getCardBadges(soldOut)).toEqual([
      { label: "Sold out", variant: "danger" },
      { label: "New", variant: "neutral" }
    ]);

    const healthyStock = makeProduct({
      variants: [makeVariant({ stock: 5 })]
    });
    expect(getCardBadges(healthyStock)).toEqual([]);
  });

  it("extracts deduplicated colors up to 4 dots with +N overflow", () => {
    const product = makeProduct({
      variants: [
        makeVariant({ id: "1", color: "Black", size: "S" }),
        makeVariant({ id: "2", color: "black", size: "M" }),
        makeVariant({ id: "3", color: "Ivory", size: "M" }),
        makeVariant({ id: "4", color: "Olive", size: "M" }),
        makeVariant({ id: "5", color: "Indigo", size: "M" }),
        makeVariant({ id: "6", color: "Crimson", size: "M" }),
        makeVariant({ id: "7", color: "Champagne", size: "M" })
      ]
    });

    const summary = getCardColors(product.variants);
    expect(summary.visible.map((c) => c.label)).toEqual(["Black", "Ivory", "Olive", "Indigo"]);
    expect(summary.overflow).toBe(2);
    expect(summary.all).toHaveLength(6);
  });

  it("returns available size pills prioritizing in-stock variants", () => {
    const product = makeProduct({
      variants: [
        makeVariant({ id: "s1", sku: "S1", color: "Black", size: "S", stock: 0 }),
        makeVariant({ id: "s2", sku: "S2", color: "Ivory", size: "S", stock: 3 }),
        makeVariant({ id: "m1", sku: "M1", color: "Black", size: "M", stock: 4 }),
        makeVariant({ id: "l1", sku: "L1", color: "Black", size: "L", stock: 0 })
      ]
    });

    const sizes = getAvailableSizes(product.variants);
    expect(sizes.map((entry) => entry.size)).toEqual(["S", "M"]);
    expect(sizes[0].variant.id).toBe("s2");
    expect(sizes[1].variant.id).toBe("m1");
  });

  it("selects default in-stock variant and resolves color/size fallbacks cleanly", () => {
    const variants = [
      makeVariant({ id: "v1", color: "Black", size: "S", stock: 0 }),
      makeVariant({ id: "v2", color: "Ivory", size: "M", stock: 5 }),
      makeVariant({ id: "v3", color: "Ivory", size: "L", stock: 2 })
    ];

    expect(pickDefaultVariant(variants)?.id).toBe("v2");
    expect(resolveVariantForSelection(variants, "ivory", "L")?.id).toBe("v3");
    expect(resolveVariantForSelection(variants, "black", "M")).toBeUndefined();
  });

  it("resolves swatch colors to semantic CSS or HSL without raw hex literals", () => {
    for (const color of ["Black", "Ivory", "Sage Green", "Crimson", "Unknown Shade"]) {
      const css = getSwatchColor(color);
      expect(css.length).toBeGreaterThan(0);
      expect(css).not.toMatch(/#/);
    }
  });

  it("handles asymmetric out-of-stock colors in QuickAdd without falling back across colors", () => {
    const asymmetricVariants: CatalogVariant[] = [
      makeVariant({ id: "v-blk-s", sku: "BLK-S", color: "Black", size: "S", stock: 5 }),
      makeVariant({ id: "v-ivr-m", sku: "IVR-M", color: "Ivory", size: "M", stock: 0 })
    ];

    // Clicking out-of-stock Ivory while Black / S is selected must switch size to Ivory's M (never keep S)
    const nextSelection = selectQuickAddColor(asymmetricVariants, "Ivory", "S");
    expect(nextSelection).toEqual({ color: "Ivory", size: "M" });

    // Resolving (Ivory, M) returns the out-of-stock Ivory variant (stock 0), never Black / S
    const resolvedIvory = resolveQuickAddVariant(
      asymmetricVariants,
      nextSelection.color,
      nextSelection.size
    );
    expect(resolvedIvory?.id).toBe("v-ivr-m");
    expect(resolvedIvory?.stock).toBe(0);

    // An unresolved cross-color pair (Ivory, S) must yield undefined instead of falling back to Black / S
    expect(resolveQuickAddVariant(asymmetricVariants, "Ivory", "S")).toBeUndefined();

    // Switching back to Black while M is selected resolves to Black's available size S
    const backToBlack = selectQuickAddColor(asymmetricVariants, "Black", "M");
    expect(backToBlack).toEqual({ color: "Black", size: "S" });
    expect(resolveQuickAddVariant(asymmetricVariants, backToBlack.color, backToBlack.size)?.id).toBe(
      "v-blk-s"
    );

    // When a new color has both OOS and in-stock sizes, selectQuickAddColor picks the in-stock size
    const multiSizeVariants: CatalogVariant[] = [
      ...asymmetricVariants,
      makeVariant({ id: "v-ivr-l", sku: "IVR-L", color: "Ivory", size: "L", stock: 3 })
    ];
    expect(selectQuickAddColor(multiSizeVariants, "Ivory", "S")).toEqual({
      color: "Ivory",
      size: "L"
    });
  });
});
