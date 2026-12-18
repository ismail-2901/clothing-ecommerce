export const RECENTLY_VIEWED_KEY = "elaris-recently-viewed";
const MAX_RECENTLY_VIEWED = 8;

export type RecentlyViewedItem = {
  id?: string;
  slug: string;
  name: string;
  category?: string;
  price: number;
  compareAtPrice?: number;
  image: string;
};

const EMPTY_RECENTLY_VIEWED: RecentlyViewedItem[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedSnapshot: RecentlyViewedItem[] = EMPTY_RECENTLY_VIEWED;

function normalizeItem(raw: unknown): RecentlyViewedItem | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;

  if (typeof candidate.slug !== "string" || typeof candidate.name !== "string") {
    return null;
  }
  const slug = candidate.slug.trim();
  const name = candidate.name.trim();
  if (!slug || !name) return null;

  if (
    typeof candidate.price !== "number" ||
    !Number.isFinite(candidate.price) ||
    candidate.price < 0
  ) {
    return null;
  }

  const image = typeof candidate.image === "string" ? candidate.image.trim() : "";
  const id = typeof candidate.id === "string" && candidate.id.trim() ? candidate.id.trim() : undefined;
  const category =
    typeof candidate.category === "string" && candidate.category.trim()
      ? candidate.category.trim()
      : undefined;
  const compareAtPrice =
    typeof candidate.compareAtPrice === "number" &&
    Number.isFinite(candidate.compareAtPrice) &&
    candidate.compareAtPrice > candidate.price
      ? candidate.compareAtPrice
      : undefined;

  const item: RecentlyViewedItem = {
    slug,
    name,
    price: candidate.price,
    image
  };
  if (id !== undefined) item.id = id;
  if (category !== undefined) item.category = category;
  if (compareAtPrice !== undefined) item.compareAtPrice = compareAtPrice;
  return item;
}

function normalizeList(items: unknown[]): RecentlyViewedItem[] {
  const result: RecentlyViewedItem[] = [];
  const seen = new Set<string>();

  for (const entry of items) {
    const normalized = normalizeItem(entry);
    if (!normalized) continue;
    const key = normalized.slug.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(normalized);
    if (result.length >= MAX_RECENTLY_VIEWED) break;
  }

  return result;
}

function parseRaw(raw: string | null): RecentlyViewedItem[] {
  if (!raw) return EMPTY_RECENTLY_VIEWED;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_RECENTLY_VIEWED;
    const normalized = normalizeList(parsed);
    return normalized.length === 0 ? EMPTY_RECENTLY_VIEWED : normalized;
  } catch {
    return EMPTY_RECENTLY_VIEWED;
  }
}

export function addRecentlyViewedItem(
  current: RecentlyViewedItem[],
  item: RecentlyViewedItem
): RecentlyViewedItem[] {
  const normalized = normalizeItem(item);
  if (!normalized) {
    return current.length <= MAX_RECENTLY_VIEWED
      ? current
      : current.slice(0, MAX_RECENTLY_VIEWED);
  }

  const key = normalized.slug.toLowerCase();
  const filtered = current.filter((entry) => entry.slug.trim().toLowerCase() !== key);
  return [normalized, ...filtered].slice(0, MAX_RECENTLY_VIEWED);
}

export function readRecentlyViewed(excludeSlug?: string): RecentlyViewedItem[] {
  if (typeof window === "undefined") {
    return EMPTY_RECENTLY_VIEWED;
  }

  let items: RecentlyViewedItem[];
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    items = parseRaw(raw);
  } catch {
    return EMPTY_RECENTLY_VIEWED;
  }

  const normalizedExclude = excludeSlug?.trim().toLowerCase();
  if (!normalizedExclude) {
    return items;
  }

  return items.filter((item) => item.slug.toLowerCase() !== normalizedExclude);
}

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function pushRecentlyViewed(item: RecentlyViewedItem): RecentlyViewedItem[] {
  const current = readRecentlyViewed();
  const normalized = normalizeItem(item);
  if (!normalized) {
    return current;
  }

  const next = addRecentlyViewedItem(current, normalized);
  const serialized = JSON.stringify(next);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RECENTLY_VIEWED_KEY, serialized);
    } catch {
      // Ignore storage failures (e.g. Safari private browsing or quota exceeded)
    }
  }

  cachedRaw = serialized;
  cachedSnapshot = next;
  notifyListeners();
  return next;
}

export function clearRecentlyViewed(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(RECENTLY_VIEWED_KEY);
    } catch {
      // Ignore storage failures
    }
  }

  cachedRaw = null;
  cachedSnapshot = EMPTY_RECENTLY_VIEWED;
  notifyListeners();
}

export function getRecentlyViewedSnapshot(): RecentlyViewedItem[] {
  if (typeof window === "undefined") {
    return EMPTY_RECENTLY_VIEWED;
  }

  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    cachedSnapshot = parseRaw(raw);
    return cachedSnapshot;
  } catch {
    return EMPTY_RECENTLY_VIEWED;
  }
}

export function getEmptyRecentlyViewed(): RecentlyViewedItem[] {
  return EMPTY_RECENTLY_VIEWED;
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key === null || event.key === RECENTLY_VIEWED_KEY) {
    cachedRaw = undefined;
    notifyListeners();
  }
}

export function subscribeRecentlyViewed(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  if (listeners.size === 0 && typeof window.addEventListener === "function") {
    window.addEventListener("storage", handleStorageEvent);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window.removeEventListener === "function") {
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}
