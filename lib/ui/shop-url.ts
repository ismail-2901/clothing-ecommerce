import type { CatalogFilter } from "@/features/catalog/data";

export type ShopSort = "featured" | "newest" | "price_asc" | "price_desc";
export type ShopDensity = "cozy" | "compact";

export type ShopQueryState = {
  category: string;
  size: string;
  color: string;
  price: string;
  q: string;
  inStock: boolean;
  sort: ShopSort;
  density: ShopDensity;
  page: number;
};

export const DEFAULT_SHOP_STATE: ShopQueryState = {
  category: "",
  size: "",
  color: "",
  price: "",
  q: "",
  inStock: false,
  sort: "featured",
  density: "cozy",
  page: 1
};

export const SHOP_PAGE_SIZE = 12;
export const MAX_SSR_PAGES = 5;
export const MAX_PG_INT4 = 2_147_483_647;
export const MAX_SHOP_PAGE = Math.floor(MAX_PG_INT4 / 100);

export const PRICE_PRESETS = [
  { value: "", label: "Any price" },
  { value: "0-1500", label: "Under ৳1,500" },
  { value: "1500-3000", label: "৳1,500 – ৳3,000" },
  { value: "3000-6000", label: "৳3,000 – ৳6,000" },
  { value: "6000-", label: "Over ৳6,000" }
] as const;

export const SIZE_OPTIONS = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "Free Size",
  "One Size"
] as const;

export const COLOR_OPTIONS = [
  "Black",
  "Ivory",
  "Charcoal",
  "Olive",
  "Sage Green",
  "Pure White",
  "Navy",
  "Emerald"
] as const;

const VALID_SORTS = new Set<ShopSort>(["featured", "newest", "price_asc", "price_desc"]);

function readRawParam(value: string | string[] | undefined): string {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" ? first.trim() : "";
}

function clampPage(raw: string): number {
  if (!raw) return 1;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(MAX_SHOP_PAGE, Math.floor(parsed));
}

function normalizeSort(raw: string): ShopSort {
  const lower = raw.toLowerCase() as ShopSort;
  return VALID_SORTS.has(lower) ? lower : "featured";
}

function normalizeDensity(raw: string): ShopDensity {
  return raw.toLowerCase() === "compact" ? "compact" : "cozy";
}

function normalizeInStock(raw: string): boolean {
  const lower = raw.toLowerCase();
  return lower === "1" || lower === "true" || lower === "yes";
}

function normalizePrice(raw: string): string {
  if (!raw) return "";
  const match = raw.match(/^(\d*)-(\d*)$/);
  if (!match) return "";
  const [, minStr, maxStr] = match;
  if (!minStr && !maxStr) return "";
  const min = minStr ? Number(minStr) : undefined;
  const max = maxStr ? Number(maxStr) : undefined;
  if (min !== undefined && (!Number.isFinite(min) || min < 0)) return "";
  if (max !== undefined && (!Number.isFinite(max) || max < 0)) return "";
  if (min !== undefined && max !== undefined && min > max) return "";
  return `${minStr}${maxStr ? `-${maxStr}` : "-"}`;
}

export function parseShopParams(
  raw: Record<string, string | string[] | undefined>
): ShopQueryState {
  const category = readRawParam(raw.category).toLowerCase();
  const size = readRawParam(raw.size);
  const color = readRawParam(raw.color);
  const price = normalizePrice(readRawParam(raw.price) || readRawParam(raw.priceRange));
  const q = readRawParam(raw.q);
  const inStock = normalizeInStock(readRawParam(raw.inStock));
  const sort = normalizeSort(readRawParam(raw.sort));
  const density = normalizeDensity(readRawParam(raw.density));
  const page = clampPage(readRawParam(raw.page));

  return {
    category,
    size,
    color,
    price,
    q,
    inStock,
    sort,
    density,
    page
  };
}

function normalizePartialState(input: Partial<ShopQueryState>): ShopQueryState {
  return {
    category: (input.category ?? "").trim().toLowerCase(),
    size: (input.size ?? "").trim(),
    color: (input.color ?? "").trim(),
    price: normalizePrice((input.price ?? "").trim()),
    q: (input.q ?? "").trim(),
    inStock: Boolean(input.inStock),
    sort: input.sort ? normalizeSort(input.sort) : "featured",
    density: input.density === "compact" ? "compact" : "cozy",
    page:
      typeof input.page === "number" && Number.isFinite(input.page) && input.page >= 1
        ? Math.min(MAX_SHOP_PAGE, Math.floor(input.page))
        : 1
  };
}

function hasQueryCriteriaChanged(a: ShopQueryState, b: ShopQueryState): boolean {
  return (
    a.category !== b.category ||
    a.size !== b.size ||
    a.color !== b.color ||
    a.price !== b.price ||
    a.q !== b.q ||
    a.inStock !== b.inStock ||
    a.sort !== b.sort
  );
}

export function applyShopStatePatch(
  current: ShopQueryState,
  patch: Partial<ShopQueryState>
): ShopQueryState {
  const merged = normalizePartialState({ ...current, ...patch });
  if (hasQueryCriteriaChanged(merged, current) && patch.page === undefined) {
    merged.page = 1;
  }
  return merged;
}

export function buildShopUrl(
  state: Partial<ShopQueryState>,
  previous?: Partial<ShopQueryState>,
  basePath = "/shop"
): string {
  const normalized = normalizePartialState(state);
  const prevNormalized = previous ? normalizePartialState(previous) : null;
  const page =
    prevNormalized && hasQueryCriteriaChanged(normalized, prevNormalized)
      ? 1
      : normalized.page;

  const sp = new URLSearchParams();
  if (normalized.category) sp.set("category", normalized.category);
  if (normalized.size) sp.set("size", normalized.size);
  if (normalized.color) sp.set("color", normalized.color);
  if (normalized.price) sp.set("price", normalized.price);
  if (normalized.q) sp.set("q", normalized.q);
  if (normalized.inStock) sp.set("inStock", "1");
  if (normalized.sort !== "featured") sp.set("sort", normalized.sort);
  if (normalized.density !== "cozy") sp.set("density", normalized.density);
  if (page > 1) sp.set("page", String(page));

  const qs = sp.toString();
  return `${basePath}${qs ? `?${qs}` : ""}`;
}

function clampPgInt4(value: number): number {
  if (!Number.isFinite(value)) return MAX_PG_INT4;
  return Math.min(MAX_PG_INT4, Math.max(0, Math.floor(value)));
}

export function parsePriceFilter(price: string): { minPrice?: number; maxPrice?: number } {
  const normalized = normalizePrice(price);
  if (!normalized) return {};
  const [minStr, maxStr] = normalized.split("-");
  const rawMin = minStr ? Number(minStr) * 100 : undefined;
  const rawMax = maxStr ? Number(maxStr) * 100 : undefined;
  return {
    minPrice: rawMin !== undefined ? clampPgInt4(rawMin) : undefined,
    maxPrice: rawMax !== undefined ? clampPgInt4(rawMax) : undefined
  };
}

export function formatPriceLabel(price: string): string {
  const preset = PRICE_PRESETS.find((p) => p.value === price);
  if (preset && preset.value) return preset.label;
  const normalized = normalizePrice(price);
  if (!normalized) return price;
  const [minStr, maxStr] = normalized.split("-");
  const fmt = (val: string) => `৳${Number(val).toLocaleString("en-US")}`;
  if (minStr && maxStr) {
    if (Number(minStr) === 0) return `Under ${fmt(maxStr)}`;
    return `${fmt(minStr)} – ${fmt(maxStr)}`;
  }
  if (minStr) return `Over ${fmt(minStr)}`;
  if (maxStr) return `Under ${fmt(maxStr)}`;
  return price;
}

export function countActiveFilters(state: ShopQueryState): number {
  return [
    state.category,
    state.size,
    state.color,
    state.price,
    state.q,
    state.inStock ? "1" : ""
  ].filter(Boolean).length;
}

export function toCatalogFilter(state: ShopQueryState): CatalogFilter {
  const { minPrice, maxPrice } = parsePriceFilter(state.price);
  return {
    category: state.category || undefined,
    size: state.size || undefined,
    color: state.color || undefined,
    q: state.q || undefined,
    minPrice,
    maxPrice,
    sort: state.sort === "featured" ? undefined : state.sort,
    inStock: state.inStock || undefined
  };
}

export function buildProductsApiQuery(
  state: ShopQueryState,
  page: number,
  perPage = SHOP_PAGE_SIZE
): string {
  const sp = new URLSearchParams();
  if (state.category) sp.set("category", state.category);
  if (state.size) sp.set("size", state.size);
  if (state.color) sp.set("color", state.color);
  if (state.q) sp.set("q", state.q);
  if (state.sort !== "featured") sp.set("sort", state.sort);
  if (state.inStock) sp.set("inStock", "1");

  const { minPrice, maxPrice } = parsePriceFilter(state.price);
  if (minPrice !== undefined) sp.set("minPrice", String(minPrice));
  if (maxPrice !== undefined) sp.set("maxPrice", String(maxPrice));

  sp.set("page", String(Math.max(1, page)));
  sp.set("per_page", String(Math.min(50, Math.max(1, perPage))));
  return sp.toString();
}

export type CategoryFilterItem = {
  id?: string;
  name: string;
  slug: string;
  parentId?: string | null;
  children?: Array<{ id?: string; name: string; slug: string }>;
};

const DEFAULT_CATEGORIES: CategoryFilterItem[] = [
  {
    name: "Women",
    slug: "women",
    children: [
      { name: "Sarees", slug: "women-saree" },
      { name: "Ethnic Wear", slug: "women-single-ethnic" },
      { name: "Shirts & Blouses", slug: "women-shirts-blouses" },
      { name: "T-Shirts & Tank Tops", slug: "women-tshirts-tanks" },
      { name: "Dresses", slug: "women-dresses" },
      { name: "Co-ord Sets", slug: "women-cord-set" },
      { name: "Jeans & Bottoms", slug: "women-baggy-jeans" },
      { name: "Outerwear", slug: "women-jacket" }
    ]
  },
  {
    name: "Men",
    slug: "men",
    children: [
      { name: "Panjabi", slug: "men-panjabi" },
      { name: "Ethnic Wear", slug: "men-waistcoat" },
      { name: "Shirts", slug: "men-shirt" },
      { name: "Polo Shirts", slug: "men-polo-shirt" },
      { name: "T-Shirts", slug: "men-t-shirt" },
      { name: "Bottoms", slug: "men-pants" },
      { name: "Outerwear", slug: "men-winter-wear" },
      { name: "Blazers & Suits", slug: "men-blazer-suit" }
    ]
  },
  {
    name: "Accessories",
    slug: "accessories",
    children: [
      { name: "Bags & Wallets", slug: "accessories-bags-wallets" },
      { name: "Belts & Leather", slug: "accessories-belts-leather" },
      { name: "Men's Accessories", slug: "accessories-men" },
      { name: "Scarves & Stoles", slug: "accessories-scarves-stoles" }
    ]
  }
];

export function normalizeCategoryTree(
  categories?: CategoryFilterItem[]
): CategoryFilterItem[] {
  if (!categories || categories.length === 0) {
    return DEFAULT_CATEGORIES;
  }

  const topLevel: CategoryFilterItem[] = [];
  const childMap = new Map<string, CategoryFilterItem[]>();

  for (const cat of categories) {
    if (cat.parentId) {
      const list = childMap.get(cat.parentId) ?? [];
      list.push(cat);
      childMap.set(cat.parentId, list);
    }
  }

  for (const cat of categories) {
    if (!cat.parentId) {
      const existingChildren = cat.children ?? [];
      const mappedChildren = cat.id ? childMap.get(cat.id) ?? [] : [];
      const merged = [...existingChildren];
      for (const mc of mappedChildren) {
        if (!merged.some((ec) => ec.slug === mc.slug)) {
          merged.push(mc);
        }
      }
      topLevel.push({ ...cat, children: merged });
    }
  }

  return topLevel.length > 0 ? topLevel : DEFAULT_CATEGORIES;
}

export function resolveCategoryLabel(
  slug: string,
  categories?: CategoryFilterItem[]
): string {
  if (!slug) return "";
  const tree = normalizeCategoryTree(categories);
  for (const parent of tree) {
    if (parent.slug === slug) return parent.name;
    const child = parent.children?.find((c) => c.slug === slug);
    if (child) return child.name;
  }
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getFilterKey(state: ShopQueryState): string {
  return [
    state.category,
    state.size,
    state.color,
    state.price,
    state.q,
    state.inStock ? "1" : "0",
    state.sort
  ].join("|");
}
