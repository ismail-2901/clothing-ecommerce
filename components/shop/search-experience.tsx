"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { LoadMoreGrid } from "@/components/shop/load-more-grid";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { CatalogProduct } from "@/features/catalog/data";
import { pushRecentSearch } from "@/lib/ui/recent-searches";
import { DEFAULT_SHOP_STATE, SHOP_PAGE_SIZE } from "@/lib/ui/shop-url";

const SEARCH_DEBOUNCE_MS = 220;

const POPULAR_CATEGORIES = [
  { label: "Women", href: "/shop?category=women" },
  { label: "Men", href: "/shop?category=men" },
  { label: "Accessories", href: "/shop?category=accessories" },
  { label: "New In", href: "/shop?sort=newest" },
  { label: "Shop All", href: "/shop" }
];

const POPULAR_TERMS = ["linen", "saree", "panjabi", "dress", "leather"];

type ApiProductPayload = Omit<CatalogProduct, "material" | "care"> & {
  material?: string;
  care?: string;
};

type SearchApiResponse = {
  products?: ApiProductPayload[];
  total?: number;
};

export type SearchExperienceProps = {
  initialQuery: string;
  initialProducts: CatalogProduct[];
  initialTotal: number;
  initialLoadedPage: number;
};

export function SearchExperience({
  initialQuery,
  initialProducts,
  initialTotal,
  initialLoadedPage
}: SearchExperienceProps) {
  const [inputValue, setInputValue] = useState(initialQuery);
  const [committedQuery, setCommittedQuery] = useState(initialQuery);
  const [products, setProducts] = useState<CatalogProduct[]>(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [loadedPage, setLoadedPage] = useState(initialLoadedPage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const cancelPending = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const executeSearch = useCallback(
    async (rawTerm: string) => {
      cancelPending();
      const trimmed = rawTerm.trim();

      if (!trimmed) {
        setCommittedQuery("");
        setProducts([]);
        setTotal(0);
        setLoadedPage(1);
        setLoading(false);
        setError(null);
        window.history.replaceState(null, "", "/search");
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);

      try {
        const sp = new URLSearchParams({
          q: trimmed,
          page: "1",
          per_page: String(SHOP_PAGE_SIZE)
        });
        const res = await fetch(`/api/products?${sp.toString()}`, {
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error("Search request failed");
        }
        const data = (await res.json()) as SearchApiResponse;
        const incoming = Array.isArray(data.products) ? data.products : [];
        const normalized: CatalogProduct[] = incoming.map((p) => ({
          ...p,
          material: p.material ?? "",
          care: p.care ?? ""
        }));

        setCommittedQuery(trimmed);
        setProducts(normalized);
        setTotal(typeof data.total === "number" ? data.total : normalized.length);
        setLoadedPage(1);

        window.history.replaceState(
          null,
          "",
          `/search?q=${encodeURIComponent(trimmed)}`
        );
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError("Unable to search right now. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [cancelPending]
  );

  useEffect(() => {
    const domValue = inputRef.current?.value?.trim() ?? "";
    if (domValue.length >= 2 && domValue !== initialQuery) {
      timerRef.current = setTimeout(() => {
        setInputValue(domValue);
        void executeSearch(domValue);
      }, 0);
    }
    return cancelPending;
  }, [cancelPending, executeSearch, initialQuery]);

  const handleInputChange = (nextValue: string) => {
    setInputValue(nextValue);
    cancelPending();

    const trimmed = nextValue.trim();
    if (!trimmed) {
      setCommittedQuery("");
      setProducts([]);
      setTotal(0);
      setLoadedPage(1);
      setLoading(false);
      setError(null);
      window.history.replaceState(null, "", "/search");
      return;
    }

    if (trimmed.length < 2) {
      setLoading(false);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(() => {
      void executeSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      pushRecentSearch(trimmed);
    }
    void executeSearch(trimmed);
  };

  const handleClear = () => {
    setInputValue("");
    void executeSearch("");
    inputRef.current?.focus();
  };

  const handleQuickTerm = (term: string) => {
    setInputValue(term);
    pushRecentSearch(term);
    void executeSearch(term);
  };

  const categoryActions = (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {POPULAR_CATEGORIES.map((cat) => (
          <Button
            key={cat.href}
            asChild
            variant={cat.href === "/shop" ? "primary" : "outline"}
            size="md"
            className="min-h-[44px]"
          >
            <Link href={cat.href}>{cat.label}</Link>
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {POPULAR_TERMS.map((term) => (
          <Chip
            key={term}
            onClick={() => handleQuickTerm(term)}
            className="capitalize"
          >
            {term}
          </Chip>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-w-0 space-y-8">
      <header className="space-y-2 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Catalog Search
        </p>
        <h1 className="font-display text-[2rem] leading-[1.06] tracking-[-0.02em] text-foreground sm:text-5xl">
          {committedQuery
            ? `Results for “${committedQuery}”`
            : "Search the Collection"}
        </h1>
      </header>

      <form
        role="search"
        method="GET"
        action="/search"
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={inputRef}
            name="q"
            type="search"
            aria-label="Search products"
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Search linen shirts, sarees, panjabi, leather totes…"
            className="pl-11 pr-12 [&::-webkit-search-cancel-button]:hidden"
          />
          {loading ? (
            <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2">
              <Spinner size="sm" />
            </div>
          ) : (
            inputValue.length > 0 && (
              <IconButton
                label="Clear search"
                size="sm"
                variant="ghost"
                onClick={handleClear}
                className="absolute right-0.5 top-1/2 -translate-y-1/2"
              >
                <X size={16} aria-hidden="true" />
              </IconButton>
            )
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          className="h-12 min-h-[44px] shrink-0 px-7"
        >
          Search
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}

      {committedQuery && !loading && (
        <p className="text-sm text-muted-foreground">
          <span className="tabular font-semibold text-foreground">{total}</span>{" "}
          {total === 1 ? "product" : "products"} found
        </p>
      )}

      {loading && products.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="space-y-3">
              <Skeleton className="aspect-[4/5] w-full rounded-[var(--radius-lg)]" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : committedQuery && products.length > 0 ? (
        <LoadMoreGrid
          key={`${committedQuery}|${total}|${loadedPage}`}
          initialProducts={products}
          totalCount={total}
          initialPage={loadedPage}
          pageSize={SHOP_PAGE_SIZE}
          queryState={{ ...DEFAULT_SHOP_STATE, q: committedQuery }}
          density="compact"
        />
      ) : committedQuery ? (
        <EmptyState
          icon={Search}
          title={`No pieces found for “${committedQuery}”`}
          description="Try another fabric, colour, or explore one of our popular categories below."
          action={categoryActions}
        />
      ) : (
        <EmptyState
          icon={Search}
          title="Discover by garment, fabric, or shade"
          description="Start typing above for instant matches, or jump directly into a curated collection."
          action={categoryActions}
        />
      )}
    </div>
  );
}
