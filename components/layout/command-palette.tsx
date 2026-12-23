"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Spinner } from "@/components/ui/spinner";
import {
  clearRecentSearches,
  getEmptyRecentSearches,
  getRecentSearchesSnapshot,
  pushRecentSearch,
  subscribeRecentSearches
} from "@/lib/ui/recent-searches";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

type SuggestionItem = {
  id: string;
  name: string;
  slug: string;
  price: number;
  image: string | null;
  category: string;
};

const QUICK_LINKS = [
  { label: "New Arrivals", href: "/shop?sort=newest" },
  { label: "Women", href: "/shop?category=women" },
  { label: "Men", href: "/shop?category=men" },
  { label: "Accessories", href: "/shop?category=accessories" },
  { label: "Special Offers", href: "/offers" }
];

const SUGGEST_DEBOUNCE_MS = 220;
let paletteOpen = false;
const paletteListeners = new Set<() => void>();

function subscribePalette(listener: () => void): () => void {
  paletteListeners.add(listener);
  return () => paletteListeners.delete(listener);
}

export function setCommandPaletteOpen(next: boolean): void {
  if (paletteOpen === next) return;
  paletteOpen = next;
  paletteListeners.forEach((listener) => listener());
}

export function openCommandPalette(): void {
  setCommandPaletteOpen(true);
}

export function closeCommandPalette(): void {
  setCommandPaletteOpen(false);
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable || Boolean(target.closest("[contenteditable='true']"));
}

export function CommandPalette({
  open: controlledOpen,
  onOpenChange
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
} = {}) {
  const router = useRouter();
  const listboxId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const storeOpen = useSyncExternalStore(subscribePalette, () => paletteOpen, () => false);
  const open = controlledOpen ?? storeOpen;
  const recentSearches = useSyncExternalStore(subscribeRecentSearches, getRecentSearchesSnapshot, getEmptyRecentSearches);

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const cancelPending = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const applySuggestResult = useCallback((items: SuggestionItem[], searched: boolean) => {
    setSuggestions(items);
    setHasSearched(searched);
    setActiveIndex(-1);
  }, []);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        cancelPending();
        setQuery("");
        setLoading(false);
        applySuggestResult([], false);
      }
      if (onOpenChange) onOpenChange(nextOpen);
      else setCommandPaletteOpen(nextOpen);
    },
    [applySuggestResult, cancelPending, onOpenChange]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        handleOpenChange(!open);
      } else if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey && !open) {
        if (isEditableElement(event.target) || isEditableElement(document.activeElement)) return;
        event.preventDefault();
        handleOpenChange(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleOpenChange, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => cancelPending, [cancelPending]);

  const scheduleSuggest = useCallback(
    (rawValue: string) => {
      cancelPending();
      setActiveIndex(-1);
      const trimmed = rawValue.trim();
      if (trimmed.length < 2) {
        setLoading(false);
        applySuggestResult([], false);
        return;
      }

      setLoading(true);
      timerRef.current = setTimeout(async () => {
        const controller = new AbortController();
        abortRef.current = controller;
        try {
          const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
          if (!res.ok) {
            applySuggestResult([], true);
            return;
          }
          const data = (await res.json().catch(() => null)) as { suggestions?: SuggestionItem[] } | null;
          applySuggestResult(Array.isArray(data?.suggestions) ? data.suggestions : [], true);
        } catch (err: unknown) {
          if (err instanceof Error && err.name !== "AbortError") applySuggestResult([], true);
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      }, SUGGEST_DEBOUNCE_MS);
    },
    [applySuggestResult, cancelPending]
  );

  const submitQuery = useCallback(
    (term: string) => {
      const trimmed = term.trim();
      if (!trimmed) return;
      pushRecentSearch(trimmed);
      handleOpenChange(false);
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    },
    [handleOpenChange, router]
  );

  const selectSuggestion = useCallback(
    (item: SuggestionItem) => {
      if (query.trim().length >= 2) pushRecentSearch(query.trim());
      handleOpenChange(false);
      router.push(`/products/${item.slug}`);
    },
    [handleOpenChange, query, router]
  );

  const trimmedQuery = query.trim();
  const showSuggestionsSection = trimmedQuery.length >= 2;
  const hasListbox = showSuggestionsSection && suggestions.length > 0;

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && suggestions[activeIndex]) selectSuggestion(suggestions[activeIndex]);
      else submitQuery(query);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Search Elaris"
      description="Find garments, fabrics, and seasonal edits."
      className="w-[min(calc(100vw-2rem),40rem)]"
      footer={
        <div className="hidden w-full items-center justify-between text-xs text-muted-foreground sm:flex">
          <span>Use arrow keys to navigate, Enter to search</span>
          <span>Esc to close</span>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="relative flex items-center">
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search Elaris catalog"
            aria-expanded={hasListbox}
            aria-controls={hasListbox ? listboxId : undefined}
            aria-activedescendant={hasListbox && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              scheduleSuggest(next);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search shawls, linen shirts, sarees..."
            className="h-12 w-full rounded-lg border border-border-strong bg-surface pl-10 pr-12 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {loading ? (
            <div className="pointer-events-none absolute right-3.5 flex items-center">
              <Spinner size="sm" />
            </div>
          ) : (
            query.length > 0 && (
              <IconButton
                label="Clear search query"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setQuery("");
                  scheduleSuggest("");
                  inputRef.current?.focus();
                }}
                className="absolute right-1"
              >
                <X size={16} aria-hidden="true" />
              </IconButton>
            )
          )}
        </div>

        {showSuggestionsSection ? (
          <div className="space-y-3">
            {suggestions.length > 0 ? (
              <div id={listboxId} role="listbox" aria-label="Search suggestions" className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
                {suggestions.map((item, idx) => (
                  <button
                    key={item.id}
                    id={`${listboxId}-option-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={idx === activeIndex}
                    onClick={() => selectSuggestion(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={cn("flex min-h-[56px] w-full items-center gap-3 px-3 py-2 text-left transition-colors cursor-pointer", idx === activeIndex ? "bg-muted" : "hover:bg-muted/60")}
                  >
                    <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-sm bg-muted">
                      {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" sizes="36px" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                      <p className="truncate text-xs capitalize text-muted-foreground">{item.category}</p>
                    </div>
                    <span className="tabular shrink-0 text-sm font-semibold text-foreground">{formatMoney(item.price)}</span>
                  </button>
                ))}
              </div>
            ) : (
              !loading &&
              hasSearched && (
                <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted-foreground">
                  No direct matches for &ldquo;{trimmedQuery}&rdquo;.
                </p>
              )
            )}

            <Link
              href={`/search?q=${encodeURIComponent(trimmedQuery)}`}
              onClick={() => {
                pushRecentSearch(trimmedQuery);
                handleOpenChange(false);
              }}
              className="flex min-h-[44px] items-center justify-between rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              <span>Search all products for &ldquo;{trimmedQuery}&rdquo;</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {recentSearches.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Recent searches</p>
                  <button type="button" onClick={() => clearRecentSearches()} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground cursor-pointer">
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((term) => (
                    <button key={term} type="button" onClick={() => submitQuery(term)} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm text-foreground transition-colors hover:bg-muted cursor-pointer">
                      <Clock size={14} aria-hidden="true" className="text-muted-foreground" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Browse collections</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_LINKS.map((link) => (
                  <Link key={link.href} href={link.href} onClick={() => handleOpenChange(false)} className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted">
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
