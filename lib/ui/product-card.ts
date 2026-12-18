import type { BadgeVariant } from "@/components/ui/badge";
import type { CatalogProduct, CatalogVariant } from "@/features/catalog/data";

export type CardBadge = {
  label: string;
  variant: BadgeVariant;
};

export type CardColor = {
  key: string;
  label: string;
};

export type CardSizeOption = {
  size: string;
  variant: CatalogVariant;
};

const SWATCH_KEYWORDS: Array<[string, string]> = [
  ["onyx", "hsl(25 14% 11%)"],
  ["noir", "hsl(25 14% 11%)"],
  ["black", "hsl(25 14% 11%)"],
  ["charcoal", "hsl(25 8% 22%)"],
  ["ivory", "hsl(40 33% 95%)"],
  ["cream", "hsl(38 30% 93%)"],
  ["white", "hsl(40 25% 98%)"],
  ["champagne", "hsl(37 38% 84%)"],
  ["beige", "hsl(34 26% 84%)"],
  ["sand", "hsl(35 28% 80%)"],
  ["taupe", "hsl(30 14% 63%)"],
  ["tan", "hsl(31 32% 68%)"],
  ["cognac", "hsl(22 52% 42%)"],
  ["camel", "hsl(31 41% 56%)"],
  ["brown", "hsl(24 28% 32%)"],
  ["olive", "hsl(82 22% 33%)"],
  ["sage", "hsl(132 16% 58%)"],
  ["emerald", "hsl(154 46% 31%)"],
  ["green", "hsl(148 30% 36%)"],
  ["teal", "hsl(182 42% 33%)"],
  ["indigo", "hsl(228 48% 30%)"],
  ["navy", "hsl(222 46% 24%)"],
  ["blue", "hsl(214 52% 54%)"],
  ["crimson", "hsl(348 72% 40%)"],
  ["maroon", "hsl(352 54% 28%)"],
  ["burgundy", "hsl(346 48% 30%)"],
  ["red", "hsl(4 66% 45%)"],
  ["blush", "hsl(352 58% 84%)"],
  ["pink", "hsl(346 54% 76%)"],
  ["coral", "hsl(14 68% 62%)"],
  ["terracotta", "hsl(18 65% 44%)"],
  ["rust", "hsl(18 58% 40%)"],
  ["marigold", "hsl(40 84% 54%)"],
  ["yellow", "hsl(45 78% 60%)"],
  ["gold", "hsl(42 62% 54%)"],
  ["plum", "hsl(312 32% 34%)"],
  ["silver", "hsl(220 10% 74%)"],
  ["gray", "hsl(28 6% 55%)"],
  ["grey", "hsl(28 6% 55%)"]
];

export function getSwatchColor(colorName: string): string {
  const normalized = colorName.trim().toLowerCase();
  for (const [keyword, cssColor] of SWATCH_KEYWORDS) {
    if (normalized.includes(keyword)) {
      return cssColor;
    }
  }
  return "var(--muted-foreground)";
}

export function pickDefaultVariant(variants: CatalogVariant[]): CatalogVariant | undefined {
  return variants.find((v) => v.stock > 0) ?? variants[0];
}

export function getDiscountPercent(variant?: CatalogVariant): number | null {
  if (!variant) return null;
  const { price, compareAtPrice } = variant;
  if (typeof compareAtPrice === "number" && compareAtPrice > price && compareAtPrice > 0) {
    return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
  }
  return null;
}

export function getTotalAvailableStock(variants: CatalogVariant[]): number {
  return variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
}

export function getCardBadges(product: CatalogProduct): CardBadge[] {
  const badges: CardBadge[] = [];
  const totalStock = getTotalAvailableStock(product.variants);
  const isSoldOut = product.variants.length === 0 || totalStock === 0;
  const primaryVariant = pickDefaultVariant(product.variants);
  const discountPct = getDiscountPercent(primaryVariant);
  const isNew = Boolean(
    product.tags?.some((t) => t.toLowerCase().includes("new")) ||
      product.collection?.toLowerCase().includes("new")
  );

  if (isSoldOut) {
    badges.push({ label: "Sold out", variant: "danger" });
  }
  if (discountPct && discountPct > 0) {
    badges.push({ label: `-${discountPct}%`, variant: "accent" });
  }
  if (!isSoldOut && totalStock >= 1 && totalStock <= 4) {
    badges.push({ label: "Low stock", variant: "warning" });
  }
  if (isNew) {
    badges.push({ label: "New", variant: "neutral" });
  }

  return badges.slice(0, 2);
}

export function getCardColors(variants: CatalogVariant[]): {
  all: CardColor[];
  visible: CardColor[];
  overflow: number;
} {
  const map = new Map<string, CardColor>();
  for (const variant of variants) {
    const label = variant.color.trim();
    if (!label) continue;
    const key = label.toLowerCase();
    if (!map.has(key)) {
      map.set(key, { key, label });
    }
  }
  const all = Array.from(map.values());
  const visible = all.slice(0, 4);
  return {
    all,
    visible,
    overflow: Math.max(0, all.length - visible.length)
  };
}

export function getAvailableSizes(variants: CatalogVariant[]): CardSizeOption[] {
  const map = new Map<string, CardSizeOption>();
  for (const variant of variants) {
    const size = variant.size.trim();
    if (!size || variant.stock <= 0) continue;
    const key = size.toLowerCase();
    if (!map.has(key)) {
      map.set(key, { size, variant });
    }
  }
  return Array.from(map.values());
}

export function getAllSizes(variants: CatalogVariant[]): string[] {
  const seen = new Map<string, string>();
  for (const variant of variants) {
    const size = variant.size.trim();
    if (!size) continue;
    const key = size.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, size);
    }
  }
  return Array.from(seen.values());
}

export function resolveVariantForSelection(
  variants: CatalogVariant[],
  color: string,
  size: string
): CatalogVariant | undefined {
  const targetColor = color.trim().toLowerCase();
  const targetSize = size.trim().toLowerCase();
  return variants.find(
    (v) =>
      v.color.trim().toLowerCase() === targetColor &&
      v.size.trim().toLowerCase() === targetSize
  );
}

export function selectQuickAddColor(
  variants: CatalogVariant[],
  nextColor: string,
  currentSize: string
): { color: string; size: string } {
  const targetColor = nextColor.trim().toLowerCase();
  const matchingCurrent = resolveVariantForSelection(variants, nextColor, currentSize);
  if (matchingCurrent && matchingCurrent.stock > 0) {
    return { color: nextColor, size: currentSize };
  }

  const firstAvailable = variants.find(
    (v) => v.color.trim().toLowerCase() === targetColor && v.stock > 0
  );
  if (firstAvailable) {
    return { color: nextColor, size: firstAvailable.size };
  }

  const firstForColor = variants.find(
    (v) => v.color.trim().toLowerCase() === targetColor
  );
  return { color: nextColor, size: firstForColor?.size ?? "" };
}

export function resolveQuickAddVariant(
  variants: CatalogVariant[],
  selectedColor: string,
  selectedSize: string
): CatalogVariant | undefined {
  const hasColors = variants.some((v) => v.color.trim().length > 0);
  const hasSizes = variants.some((v) => v.size.trim().length > 0);

  if (hasColors && hasSizes) {
    return resolveVariantForSelection(variants, selectedColor, selectedSize);
  }
  if (hasColors) {
    const targetColor = selectedColor.trim().toLowerCase();
    return variants.find((v) => v.color.trim().toLowerCase() === targetColor);
  }
  if (hasSizes) {
    const targetSize = selectedSize.trim().toLowerCase();
    return variants.find((v) => v.size.trim().toLowerCase() === targetSize);
  }
  return pickDefaultVariant(variants);
}
