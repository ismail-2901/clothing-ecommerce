export const RECENT_SEARCHES_KEY = "elaris-recent-searches";
const MAX_RECENT_SEARCHES = 6;
const EMPTY_SEARCHES: string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedSnapshot: string[] = EMPTY_SEARCHES;

function normalizeList(items: unknown[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (trimmed.length < 2) continue;
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    result.push(trimmed);
    if (result.length >= MAX_RECENT_SEARCHES) break;
  }

  return result;
}

export function addRecentSearchTerm(current: string[], term: string): string[] {
  const trimmed = term.trim();
  if (trimmed.length < 2) {
    return current.length <= MAX_RECENT_SEARCHES
      ? current
      : current.slice(0, MAX_RECENT_SEARCHES);
  }

  const lower = trimmed.toLowerCase();
  const filtered = current.filter((item) => item.trim().toLowerCase() !== lower);
  return [trimmed, ...filtered].slice(0, MAX_RECENT_SEARCHES);
}

function parseRaw(raw: string | null): string[] {
  if (!raw) return EMPTY_SEARCHES;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return EMPTY_SEARCHES;
    const normalized = normalizeList(parsed);
    return normalized.length === 0 ? EMPTY_SEARCHES : normalized;
  } catch {
    return EMPTY_SEARCHES;
  }
}

export function readRecentSearches(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_SEARCHES;
  }
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    return parseRaw(raw);
  } catch {
    return EMPTY_SEARCHES;
  }
}

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function pushRecentSearch(term: string): string[] {
  const current = readRecentSearches();
  const trimmed = term.trim();
  if (trimmed.length < 2) {
    return current;
  }

  const next = addRecentSearchTerm(current, trimmed);
  const serialized = JSON.stringify(next);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RECENT_SEARCHES_KEY, serialized);
    } catch {
      // Ignore storage failures (e.g. Safari private browsing or quota exceeded)
    }
  }

  cachedRaw = serialized;
  cachedSnapshot = next;
  notifyListeners();
  return next;
}

export function clearRecentSearches(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage failures
    }
  }

  cachedRaw = null;
  cachedSnapshot = EMPTY_SEARCHES;
  notifyListeners();
}

export function getRecentSearchesSnapshot(): string[] {
  if (typeof window === "undefined") {
    return EMPTY_SEARCHES;
  }
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    cachedSnapshot = parseRaw(raw);
    return cachedSnapshot;
  } catch {
    return EMPTY_SEARCHES;
  }
}

export function getEmptyRecentSearches(): string[] {
  return EMPTY_SEARCHES;
}

export function subscribeRecentSearches(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === RECENT_SEARCHES_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };

  if (listeners.size === 0 && typeof window.addEventListener === "function") {
    window.addEventListener("storage", handleStorage);
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window.removeEventListener === "function") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}
