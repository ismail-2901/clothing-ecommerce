import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as getProductsRoute } from "@/app/api/products/route";
import { prisma } from "@/db/prisma";
import * as catalogData from "@/features/catalog/data";
import {
  DEFAULT_SHOP_STATE,
  MAX_PG_INT4,
  MAX_SHOP_PAGE,
  applyShopStatePatch,
  buildShopUrl,
  countActiveFilters,
  formatPriceLabel,
  parsePriceFilter,
  parseShopParams,
  toCatalogFilter
} from "@/lib/ui/shop-url";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("parseShopParams", () => {
  it("returns default state for empty params", () => {
    expect(parseShopParams({})).toEqual(DEFAULT_SHOP_STATE);
  });

  it("clamps invalid page values like -5, 0, abc, and floats to valid positive integers", () => {
    expect(parseShopParams({ page: "-5" }).page).toBe(1);
    expect(parseShopParams({ page: "0" }).page).toBe(1);
    expect(parseShopParams({ page: "abc" }).page).toBe(1);
    expect(parseShopParams({ page: "12px" }).page).toBe(1);
    expect(parseShopParams({ page: "2.9" }).page).toBe(2);
    expect(parseShopParams({ page: ["3", "9"] }).page).toBe(3);
  });

  it("normalizes sort, density, category, size, color, price, q, and inStock", () => {
    expect(
      parseShopParams({
        category: " Women-Saree ",
        size: " M ",
        color: " Black ",
        price: "1500-3000",
        q: "  linen shirt ",
        inStock: "1",
        sort: "price_asc",
        density: "compact",
        page: "2"
      })
    ).toEqual({
      category: "women-saree",
      size: "M",
      color: "Black",
      price: "1500-3000",
      q: "linen shirt",
      inStock: true,
      sort: "price_asc",
      density: "compact",
      page: 2
    });
  });

  it("falls back to safe defaults for unknown sort, density, malformed price, and falsy inStock", () => {
    expect(
      parseShopParams({
        sort: "random_sort",
        density: "ultra",
        price: "3000-1000",
        inStock: "false"
      })
    ).toEqual({
      ...DEFAULT_SHOP_STATE,
      sort: "featured",
      density: "cozy",
      price: "",
      inStock: false
    });
  });

  it("accepts legacy priceRange param as fallback for price and truthy inStock values", () => {
    const parsed = parseShopParams({
      priceRange: "3500-",
      inStock: "true"
    });
    expect(parsed.price).toBe("3500-");
    expect(parsed.inStock).toBe(true);
  });
});

describe("buildShopUrl & applyShopStatePatch", () => {
  it("omits default values and returns /shop when all fields are defaults", () => {
    expect(buildShopUrl({})).toBe("/shop");
    expect(
      buildShopUrl({
        category: "",
        size: "",
        color: "",
        price: "",
        q: "",
        inStock: false,
        sort: "featured",
        density: "cozy",
        page: 1
      })
    ).toBe("/shop");
  });

  it("serializes active filters, sort, density, and page > 1", () => {
    expect(
      buildShopUrl({
        category: "women",
        size: "M",
        color: "Black",
        price: "1500-3000",
        q: "silk",
        inStock: true,
        sort: "price_desc",
        density: "compact",
        page: 2
      })
    ).toBe(
      "/shop?category=women&size=M&color=Black&price=1500-3000&q=silk&inStock=1&sort=price_desc&density=compact&page=2"
    );
  });

  it("resets page to 1 when a filter or sort changes relative to previous state", () => {
    const prev = parseShopParams({
      category: "women",
      size: "M",
      density: "compact",
      page: "3"
    });

    expect(buildShopUrl({ ...prev, category: "men" }, prev)).toBe(
      "/shop?category=men&size=M&density=compact"
    );

    expect(buildShopUrl({ ...prev, sort: "newest" }, prev)).toBe(
      "/shop?category=women&size=M&sort=newest&density=compact"
    );

    expect(buildShopUrl({ ...prev, inStock: true }, prev)).toBe(
      "/shop?category=women&size=M&inStock=1&density=compact"
    );
  });

  it("preserves page when only density or page changes", () => {
    const prev = parseShopParams({
      category: "women",
      page: "3"
    });

    expect(buildShopUrl({ ...prev, density: "compact" }, prev)).toBe(
      "/shop?category=women&density=compact&page=3"
    );

    const patched = applyShopStatePatch(prev, { size: "L" });
    expect(patched.page).toBe(1);
    expect(patched.size).toBe("L");
  });
});

describe("price, count, and catalog filter helpers", () => {
  it("converts BDT price range strings to minor units (paisa)", () => {
    expect(parsePriceFilter("")).toEqual({});
    expect(parsePriceFilter("0-1500")).toEqual({ minPrice: 0, maxPrice: 150000 });
    expect(parsePriceFilter("1500-3000")).toEqual({ minPrice: 150000, maxPrice: 300000 });
    expect(parsePriceFilter("6000-")).toEqual({ minPrice: 600000, maxPrice: undefined });
  });

  it("formats readable price chip labels and counts active filters accurately", () => {
    expect(formatPriceLabel("0-1500")).toMatch(/1,500/);
    expect(formatPriceLabel("1500-3000")).toMatch(/1,500.*3,000/);
    expect(formatPriceLabel("6000-")).toMatch(/6,000/);

    const state = parseShopParams({
      category: "women",
      size: "M",
      inStock: "1",
      sort: "newest",
      density: "compact",
      page: "2"
    });
    expect(countActiveFilters(state)).toBe(3);

    expect(toCatalogFilter(state)).toEqual({
      category: "women",
      size: "M",
      color: undefined,
      q: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      sort: "newest",
      inStock: true
    });
  });

  it("clamps oversized prices and pages to safe 32-bit PostgreSQL INT4 bounds and ignores whitespace prices in /api/products", async () => {
    expect(parseShopParams({ page: "999999999999" }).page).toBe(MAX_SHOP_PAGE);
    expect(MAX_SHOP_PAGE * 100).toBeLessThanOrEqual(MAX_PG_INT4);

    expect(parsePriceFilter("999999999-9999999999")).toEqual({
      minPrice: MAX_PG_INT4,
      maxPrice: MAX_PG_INT4
    });

    const spy = vi
      .spyOn(catalogData, "getFilteredProducts")
      .mockResolvedValue({ products: [], total: 0 });

    const req = new NextRequest(
      "http://localhost:3001/api/products?minPrice=%20%20%20&maxPrice=999999999999&page=999999999999&per_page=50"
    );
    const res = await getProductsRoute(req);
    expect(res.status).toBe(200);

    expect(spy).toHaveBeenCalledTimes(1);
    const [calledFilter, calledPagination] = spy.mock.calls[0];
    expect(calledFilter.minPrice).toBeUndefined();
    expect(calledFilter.maxPrice).toBe(MAX_PG_INT4);
    expect(calledPagination?.page).toBeLessThanOrEqual(Math.floor(MAX_PG_INT4 / 50));
    expect(((calledPagination?.page ?? 1) - 1) * (calledPagination?.perPage ?? 50)).toBeLessThanOrEqual(
      MAX_PG_INT4
    );

    spy.mockRestore();
    const findManySpy = vi.spyOn(prisma.product, "findMany");
    const dbRes = await catalogData.getFilteredProducts(
      { minPrice: 99_999_999_999, maxPrice: 99_999_999_999 },
      { page: 999_999_999, perPage: 50 }
    );
    expect(dbRes).toEqual({ products: [], total: 0 });
    expect(findManySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          basePrice: { gte: MAX_PG_INT4, lte: MAX_PG_INT4 }
        }),
        skip: (Math.floor(MAX_PG_INT4 / 50) - 1) * 50,
        take: 50
      })
    );
  });
});
