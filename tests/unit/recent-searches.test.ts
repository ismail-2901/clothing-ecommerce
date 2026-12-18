import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addRecentSearchTerm,
  clearRecentSearches,
  pushRecentSearch,
  RECENT_SEARCHES_KEY,
  readRecentSearches
} from "@/lib/ui/recent-searches";

describe("addRecentSearchTerm", () => {
  it("trims whitespace and prepends valid terms", () => {
    expect(addRecentSearchTerm([], "  linen shirt  ")).toEqual(["linen shirt"]);
    expect(addRecentSearchTerm(["linen shirt"], "silk saree")).toEqual([
      "silk saree",
      "linen shirt"
    ]);
  });

  it("ignores terms shorter than 2 characters after trimming", () => {
    expect(addRecentSearchTerm(["linen shirt"], "")).toEqual(["linen shirt"]);
    expect(addRecentSearchTerm(["linen shirt"], "   ")).toEqual(["linen shirt"]);
    expect(addRecentSearchTerm(["linen shirt"], "a")).toEqual(["linen shirt"]);
    expect(addRecentSearchTerm(["linen shirt"], " x ")).toEqual(["linen shirt"]);
  });

  it("deduplicates case-insensitively and moves the matched term to the front", () => {
    const initial = ["Cotton Panjabi", "Silk Shawl", "Linen Trouser"];
    expect(addRecentSearchTerm(initial, "silk shawl")).toEqual([
      "silk shawl",
      "Cotton Panjabi",
      "Linen Trouser"
    ]);
  });

  it("caps stored history at 6 entries", () => {
    const initial = ["one", "two", "three", "four", "five", "six"];
    expect(addRecentSearchTerm(initial, "seven")).toEqual([
      "seven",
      "one",
      "two",
      "three",
      "four",
      "five"
    ]);
  });
});

describe("recent searches localStorage persistence", () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
        writable: true
      });
    }
  });

  function stubStorage(store = new Map<string, string>()) {
    const storage: Storage = {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (key: string) => store.get(key) ?? null,
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      removeItem: (key: string) => {
        store.delete(key);
      },
      setItem: (key: string, value: string) => {
        store.set(key, value);
      }
    };

    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage: storage,
        addEventListener: () => {},
        removeEventListener: () => {}
      },
      configurable: true,
      writable: true
    });

    return store;
  }

  it("pushes, reads, and clears recent searches under the expected key", () => {
    const store = stubStorage();

    expect(readRecentSearches()).toEqual([]);
    expect(pushRecentSearch("  shawl  ")).toEqual(["shawl"]);
    expect(pushRecentSearch("linen")).toEqual(["linen", "shawl"]);
    expect(store.get(RECENT_SEARCHES_KEY)).toBe(JSON.stringify(["linen", "shawl"]));
    expect(readRecentSearches()).toEqual(["linen", "shawl"]);

    clearRecentSearches();
    expect(readRecentSearches()).toEqual([]);
  });

  it("recovers cleanly from corrupt localStorage payloads", () => {
    const store = stubStorage(new Map([[RECENT_SEARCHES_KEY, "{not-valid-json"]]));
    expect(readRecentSearches()).toEqual([]);

    store.set(RECENT_SEARCHES_KEY, JSON.stringify({ bad: true }));
    expect(readRecentSearches()).toEqual([]);
  });

  it("survives throwing localStorage without propagating errors", () => {
    Object.defineProperty(globalThis, "window", {
      value: {
        get localStorage(): Storage {
          throw new Error("storage blocked");
        }
      },
      configurable: true,
      writable: true
    });

    expect(readRecentSearches()).toEqual([]);
    expect(pushRecentSearch("shawl")).toEqual(["shawl"]);
    expect(() => clearRecentSearches()).not.toThrow();
  });
});
