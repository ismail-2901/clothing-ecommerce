import { NextRequest, NextResponse } from "next/server";
import { getFilteredProducts, type CatalogFilter } from "@/features/catalog/data";
import { MAX_PG_INT4, parsePriceFilter } from "@/lib/ui/shop-url";
import { rateLimiter } from "@/lib/rate-limit/rate-limit";
import { getClientIp } from "@/lib/auth/otp";

function parseOptionalPrice(raw: string | null): number | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.min(MAX_PG_INT4, Math.floor(parsed));
}

function parseOptionalSort(raw: string | null): CatalogFilter["sort"] {
  if (raw === "price_asc" || raw === "price_desc" || raw === "newest") {
    return raw;
  }
  return undefined;
}

export async function GET(request: NextRequest) {
  // BUG-34 FIX: Rate limit public products listing endpoint (120 req/min per IP)
  const ip = getClientIp(request);
  const rl = await rateLimiter.consume(`products-list:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429 }
    );
  }

  const { searchParams } = request.nextUrl;

  const q        = searchParams.get("q")?.trim();
  const category = searchParams.get("category")?.trim();
  const color    = searchParams.get("color")?.trim();
  const size     = searchParams.get("size")?.trim();
  const sort     = parseOptionalSort(searchParams.get("sort")?.trim() ?? null);
  const inStockRaw = searchParams.get("inStock")?.trim()?.toLowerCase();
  const inStock  = inStockRaw === "1" || inStockRaw === "true" ? true : undefined;

  const parsedRange = parsePriceFilter(searchParams.get("price")?.trim() ?? "");
  const minPrice = parseOptionalPrice(searchParams.get("minPrice")) ?? parsedRange.minPrice;
  const maxPrice = parseOptionalPrice(searchParams.get("maxPrice")) ?? parsedRange.maxPrice;

  const perPage  = Math.min(50, Math.max(1, parseInt(searchParams.get("per_page") ?? "20", 10) || 20));
  const maxPage  = Math.floor(MAX_PG_INT4 / perPage);
  const page     = Math.min(maxPage, Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1));

  // Priority-3: SQL pagination -- DB sends only the requested page of rows
  const { products, total } = await getFilteredProducts(
    { q, category, color, size, sort, minPrice, maxPrice, inStock },
    { page, perPage }
  );

  return NextResponse.json({
    products: products.map((p) => ({
      id:           p.id,
      name:         p.name,
      slug:         p.slug,
      category:     p.category,
      categorySlug: p.categorySlug,
      collection:   p.collection,
      description:  p.description,
      tags:         p.tags,
      images:       p.images,
      variants:     p.variants
    })),
    total,
    page,
    perPage,
    totalPages: Math.ceil(total / perPage)
  });
}