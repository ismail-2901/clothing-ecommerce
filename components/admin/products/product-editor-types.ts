export type CategoryOption = {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  parent?: { id: string; name: string } | null;
  children?: Array<{ id: string; name: string; slug: string }>;
};

export type VariantGroup = {
  id: string;
  color: string;
  sizes: string[];
  sku: string;
  stockQuantity: number;
  priceOverride?: number;
};

export type ProductFormInitialData = {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  basePrice: number;
  material?: string | null;
  careInstructions?: string | null;
  status: "PUBLISHED" | "DRAFT";
  imageUrl?: string | null;
  variantGroups: VariantGroup[];
};

export const SIZE_CATEGORIES: Record<string, string[]> = {
  "Alpha Sizing": ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"],
  "Waist / Bottoms": ["28", "30", "32", "34", "36", "38", "40", "42"],
  Footwear: ["EU38", "EU39", "EU40", "EU41", "EU42", "EU43", "EU44", "EU45"],
  Universal: ["One Size", "Free Size"]
};
