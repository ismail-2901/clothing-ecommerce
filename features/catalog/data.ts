import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/db/prisma";
import { cacheGet, cacheSet, cacheDelPattern } from "@/lib/redis/cache";

export type CatalogVariant = {
  id: string;
  sku: string;
  color: string;
  size: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
};

export type CatalogProduct = {
  id: string;
  name: string;
  slug: string;
  category: string;
  categorySlug: string;
  collection: string;
  description: string;
  material: string;
  care: string;
  tags: string[];
  images: Array<{
    src: string;
    alt: string;
  }>;
  variants: CatalogVariant[];
};

export type ProductReviewItem = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  authorName: string;
  createdAt: string;
  isVerifiedPurchase: boolean;
};

export type ProductReviewSummary = {
  averageRating: number;
  totalCount: number;
  verifiedCount: number;
  reviews: ProductReviewItem[];
};

export type CatalogFilter = {
  category?: string;
  color?: string;
  size?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "price_asc" | "price_desc" | "newest";
  inStock?: boolean;
};


// Priority-3: pagination is now done in SQL, not JS
export type PaginatedCatalogResult = {
  products: CatalogProduct[];
  total: number;
};

const defaultCategories = [
  {
    name: "Men",
    slug: "men",
    image: "https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Women",
    slug: "women",
    image: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    name: "Accessories",
    slug: "accessories",
    image: "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=1200&q=80"
  }
];

const defaultOffers = [
  {
    title: "Welcome offer",
    summary: "Sign up and get savings on your first purchase.",
    code: "WELCOME10"
  },
  {
    title: "Free delivery threshold",
    summary: "Free delivery for eligible orders across Bangladesh.",
    code: "SHIPFREE"
  }
];

const productInclude = {
  category: true,
  collection: true,
  images: { orderBy: { position: "asc" as const } },
  variants: { where: { deletedAt: null } },
  tags: true
};

type DbProduct = Prisma.ProductGetPayload<{
  include: typeof productInclude;
}>;

// BUG-27 FIX: Strongly typed from Prisma schema rather than using unchecked any
function mapDbProductToCatalogProduct(p: DbProduct): CatalogProduct {
  const images =
    p.images.length > 0
      ? p.images.map((img) => ({ src: img.url, alt: img.alt || p.name }))
      : [
          {
            src: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=80",
            alt: p.name
          }
        ];

  const rawVariants = p.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    color: v.color,
    size: v.size.trim(),
    price: v.priceOverride ?? p.basePrice,
    compareAtPrice: p.salePrice ?? undefined,
    stock: v.stockQuantity
  }));

  // Expand any legacy comma-combined sizes ("M, L, XL" -> 3 entries)
  const expanded = rawVariants.flatMap((v) => {
    if (!v.size.includes(",")) return [v];
    return v.size
      .split(",")
      .map((s: string) => s.trim())
      .filter(Boolean)
      .map((size: string) => ({ ...v, size }));
  });

  // Deduplicate by color+size (case-insensitive) -- keep highest stock entry
  const seen = new Map<string, (typeof expanded)[0]>();
  for (const v of expanded) {
    const key = `${v.color.trim().toLowerCase()}||${v.size.trim().toLowerCase()}`;
    const existing = seen.get(key);
    if (!existing || v.stock > existing.stock) {
      seen.set(key, v);
    }
  }
  const variants = Array.from(seen.values());

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category: p.category?.name || "Clothing",
    categorySlug: p.category?.slug || "clothing",
    collection: p.collection?.name || "General",
    description: p.description,
    material: p.material || "",
    care: p.careInstructions || "",
    tags: p.tags.map((t) => t.name),
    images,
    variants
  };
}

const MAX_PG_INT4 = 2_147_483_647;

function clampPgInt4(value: number): number {
  if (!Number.isFinite(value)) return MAX_PG_INT4;
  return Math.min(MAX_PG_INT4, Math.max(0, Math.floor(value)));
}

/**
 * Build the shared Prisma where clause from a CatalogFilter.
 * Pure function used for both findMany and count queries.
 */
function buildWhereClause(filter: CatalogFilter): Record<string, unknown> {
  const where: Record<string, unknown> = {
    deletedAt: null,
    status: "PUBLISHED"
  };

  if (filter.category) {
    where.category = {
      OR: [
        { slug: filter.category },
        { parent: { slug: filter.category } }
      ]
    };
  }

  if (filter.size || filter.color || filter.inStock) {
    where.variants = {
      some: {
        deletedAt: null,
        ...(filter.size && { size: { contains: filter.size, mode: "insensitive" } }),
        ...(filter.color && { color: { equals: filter.color, mode: "insensitive" } }),
        ...(filter.inStock && { stockQuantity: { gt: 0 } })
      }
    };
  }

  if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
    const gte = filter.minPrice !== undefined ? clampPgInt4(filter.minPrice) : undefined;
    const lte = filter.maxPrice !== undefined ? clampPgInt4(filter.maxPrice) : undefined;
    where.basePrice = {
      ...(gte !== undefined && { gte }),
      ...(lte !== undefined && { lte })
    };
  }

  if (filter.q?.trim()) {
    const query = filter.q.trim();
    where.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
      { tags: { some: { name: { contains: query, mode: "insensitive" } } } }
    ];
  }

  return where;
}

export async function getAllProducts(): Promise<CatalogProduct[]> {
  const cacheKey = "catalog:all";
  const cached = await cacheGet<CatalogProduct[]>(cacheKey);
  if (cached) return cached;

  try {
    const dbProducts = await prisma.product.findMany({
      where: { deletedAt: null, status: "PUBLISHED" },
      include: productInclude,
      orderBy: { createdAt: "desc" }
    });

    const products = dbProducts.map(mapDbProductToCatalogProduct);
    await cacheSet(cacheKey, products, 300); // 5 min cache
    return products;
  } catch (err) {
    console.error("[catalog:db]", err);
    return [];
  }
}

/**
 * Priority-3: Paginated product query using SQL LIMIT/OFFSET.
 * Returns products for the requested page AND the total matching count,
 * so callers never need to fetch all rows just to compute pagination.
 *
 * MED-01: Default perPage reduced from 1000 to safe bounded value of 50.
 * Callers requesting another valid limit are preserved up to safe max 100.
 */
export async function getFilteredProducts(
  filter: CatalogFilter,
  pagination?: { page?: number; perPage?: number }
): Promise<PaginatedCatalogResult> {
  const requestedLimit = pagination?.perPage;
  const perPage =
    requestedLimit !== undefined && Number.isFinite(requestedLimit)
      ? Math.min(100, Math.max(1, Math.floor(requestedLimit)))
      : 50;
  const maxPage = Math.floor(MAX_PG_INT4 / perPage);
  const requestedPage = pagination?.page;
  const page =
    requestedPage !== undefined && Number.isFinite(requestedPage)
      ? Math.min(maxPage, Math.max(1, Math.floor(requestedPage)))
      : 1;

  const cacheKey = `catalog:v2:filtered:${JSON.stringify({ filter, page, perPage })}`;
  const cached = await cacheGet<PaginatedCatalogResult>(cacheKey);
  if (cached) return cached;

  try {
    const where = buildWhereClause(filter);

    // Build orderBy from sort param — default to newest first with deterministic tie-breaker
    type OrderBy = Array<{
      createdAt?: "asc" | "desc";
      basePrice?: "asc" | "desc";
      id?: "asc" | "desc";
    }>;
    const orderBy: OrderBy =
      filter.sort === "price_asc"
        ? [{ basePrice: "asc" }, { id: "asc" }]
        : filter.sort === "price_desc"
          ? [{ basePrice: "desc" }, { id: "asc" }]
          : [{ createdAt: "desc" }, { id: "asc" }];

    // Priority-3: Run count and page query in parallel -- single DB round-trip pair
    const [dbProducts, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy,
        skip: (page - 1) * perPage,
        take: perPage
      }),
      prisma.product.count({ where })
    ]);


    let products = dbProducts.map(mapDbProductToCatalogProduct);

    // BUG-36 FIX: When filtering by size or color, post-filter the product's variants
    // so only the matching active variants are returned, and products with 0 matching
    // variants after filtering are excluded.
    if (filter.size || filter.color) {
      products = products
        .map((p) => {
          const matchingVariants = p.variants.filter((v) => {
            const matchSize =
              !filter.size || v.size.toLowerCase().includes(filter.size.toLowerCase());
            const matchColor =
              !filter.color || v.color.toLowerCase() === filter.color.toLowerCase();
            const matchStock = !filter.inStock || v.stock > 0;
            return matchSize && matchColor && matchStock;
          });
          return { ...p, variants: matchingVariants };
        })
        .filter((p) => p.variants.length > 0);
    }

    const result: PaginatedCatalogResult = { products, total };
    await cacheSet(cacheKey, result, 300); // 5 min cache
    return result;
  } catch (err) {
    console.error("[catalog:getFilteredProducts]", err);
    return { products: [], total: 0 };
  }
}

// Wrapped with React cache() so generateMetadata and the page component
// share a single DB call within the same SSR request — eliminates double-fetch (P1).
export const getProductBySlug = cache(async function getProductBySlugImpl(
  slug: string
): Promise<CatalogProduct | undefined> {
  const cacheKey = `catalog:slug:${slug}`;
  const cached = await cacheGet<CatalogProduct>(cacheKey);
  if (cached) return cached;

  try {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: productInclude
    });

    if (!product || product.deletedAt !== null || product.status !== "PUBLISHED") {
      return undefined;
    }

    const mapped = mapDbProductToCatalogProduct(product);
    await cacheSet(cacheKey, mapped, 600); // 10 min cache for PDP
    return mapped;
  } catch (err) {
    console.error("[catalog:getProductBySlug]", err);
    return undefined;
  }
});

export async function getProductReviews(productId: string): Promise<ProductReviewSummary> {
  try {
    // MED-11: Fetch reviews first, then scope verified purchase check strictly to reviewers
    const reviews = await prisma.review.findMany({
      where: { productId, isVisible: true, deletedAt: null },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" }
    });

    if (reviews.length === 0) {
      return { averageRating: 0, totalCount: 0, verifiedCount: 0, reviews: [] };
    }

    const reviewerUserIds = Array.from(
      new Set(reviews.map((r) => r.userId).filter((id): id is string => Boolean(id)))
    );

    const verifiedUserIds = new Set<string>();
    if (reviewerUserIds.length > 0) {
      const verifiedOrders = await prisma.orderItem.findMany({
        where: {
          productId,
          order: {
            userId: { in: reviewerUserIds },
            paymentStatus: "PAID"
          }
        },
        select: { order: { select: { userId: true } } }
      });

      for (const item of verifiedOrders) {
        if (item.order?.userId) verifiedUserIds.add(item.order.userId);
      }
    }

    const totalCount = reviews.length;
    const sumRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = Number((sumRating / totalCount).toFixed(1));
    const verifiedCount = reviews.filter(
      (r) => r.userId && verifiedUserIds.has(r.userId)
    ).length;

    const formattedReviews: ProductReviewItem[] = reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      body: r.body,
      authorName: r.user?.name || "Customer",
      createdAt: r.createdAt.toISOString(),
      isVerifiedPurchase: Boolean(r.userId && verifiedUserIds.has(r.userId))
    }));

    return { averageRating, totalCount, verifiedCount, reviews: formattedReviews };
  } catch (err) {
    console.error("[catalog:reviews]", err);
    return { averageRating: 0, totalCount: 0, verifiedCount: 0, reviews: [] };
  }
}

export async function getCatalogHighlights() {
  const cacheKey = "catalog:highlights";
  const cached = await cacheGet<Awaited<ReturnType<typeof _buildHighlights>>>(cacheKey);
  if (cached) return cached;

  const result = await _buildHighlights();
  await cacheSet(cacheKey, result, 120);
  return result;
}

async function _buildHighlights() {
  // M3: fetch only 12 curated products — default perPage of 1000 was wasteful
  const { products } = await getFilteredProducts({}, { page: 1, perPage: 12 });
  return {
    hero: {
      kicker: "Single-brand clothing commerce",
      title: "A sharper way to shop essentials.",
      copy: "Minimal, fast, and ready for real inventory, grounded AI assistance, checkout, admin operations, and production integrations.",
      image:
        "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1400&q=80",
      imageAlt: "Clothing store interior with curated fashion pieces"
    },
    categories: defaultCategories,
    offers: defaultOffers,
    curatedProducts: products
  };
}

/**
 * Call this after any admin product mutation to invalidate catalog caches.
 */
export async function invalidateCatalogCache() {
  await cacheDelPattern("catalog:*");
}

/**
 * E2: Fetch related products from the same category, excluding the current product.
 * Used for "Complete the Look" / "You May Also Like" on PDP.
 * Wrapped with React cache() so it can be called from both the page and generateMetadata
 * without an extra DB round-trip within the same SSR render.
 */
export const getRelatedProducts = cache(async function getRelatedProductsImpl(
  categorySlug: string,
  excludeProductId: string,
  limit = 4
): Promise<CatalogProduct[]> {
  const cacheKey = `catalog:related:${categorySlug}:${excludeProductId}:${limit}`;
  const cached = await cacheGet<CatalogProduct[]>(cacheKey);
  if (cached) return cached;

  try {
    const dbProducts = await prisma.product.findMany({
      where: {
        deletedAt: null,
        status: "PUBLISHED",
        id: { not: excludeProductId },
        category: { slug: categorySlug }
      },
      include: productInclude,
      orderBy: { createdAt: "desc" },
      take: limit
    });

    const products = dbProducts.map(mapDbProductToCatalogProduct);
    await cacheSet(cacheKey, products, 120);
    return products;
  } catch (err) {
    console.error("[catalog:related]", err);
    return [];
  }
});