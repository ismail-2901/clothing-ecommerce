import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addRecentlyViewedItem,
  clearRecentlyViewed,
  getRecentlyViewedSnapshot,
  pushRecentlyViewed,
  RECENTLY_VIEWED_KEY,
  readRecentlyViewed,
  subscribeRecentlyViewed,
  type RecentlyViewedItem
} from "@/lib/ui/recently-viewed";

function makeItem(n: number, overrides: Partial<RecentlyViewedItem> = {}): RecentlyViewedItem {
  return {
    id: `prod-${n}`,
    slug: `product-${n}`,
    name: `Editorial Piece ${n}`,
    category: "Women",
    price: 450000 + n * 10000,
    image: `/img-${n}.jpg`,
    ...overrides
  };
}

describe("addRecentlyViewedItem", () => {
  it("prepends valid items and trims whitespace from text fields", () => {
    const first = addRecentlyViewedItem(
      [],
      makeItem(1, {
        slug: "  linen-shirt  ",
        name: "  Black Linen Shirt  ",
        category: "  Men  "
      })
    );

    expect(first).toEqual([
      {
        id: "prod-1",
        slug: "linen-shirt",
        name: "Black Linen Shirt",
        category: "Men",
        price: 460000,
        image: "/img-1.jpg"
      }
    ]);

    const second = addRecentlyViewedItem(first, makeItem(2));
    expect(second.map((item) => item.slug)).toEqual(["product-2", "linen-shirt"]);
  });

  it("ignores items with blank slug or name", () => {
    const existing = [makeItem(1)];
    expect(addRecentlyViewedItem(existing, makeItem(2, { slug: "   " }))).toEqual(existing);
    expect(addRecentlyViewedItem(existing, makeItem(2, { name: "" }))).toEqual(existing);
  });

  it("deduplicates by slug case-insensitively and moves the revisited item to the front", () => {
    const initial = [makeItem(1), makeItem(2), makeItem(3)];
    const updated = addRecentlyViewedItem(
      initial,
      makeItem(2, { slug: "PRODUCT-2", name: "Updated Piece 2", price: 520000 })
    );

    expect(updated.map((item) => item.slug)).toEqual(["PRODUCT-2", "product-1", "product-3"]);
    expect(updated[0].name).toBe("Updated Piece 2");
    expect(updated[0].price).toBe(520000);
  });

  it("caps stored history at 8 entries", () => {
    let list: RecentlyViewedItem[] = [];
    for (let i = 1; i <= 10; i++) {
      list = addRecentlyViewedItem(list, makeItem(i));
    }

    expect(list).toHaveLength(8);
    expect(list.map((item) => item.slug)).toEqual([
      "product-10",
      "product-9",
      "product-8",
      "product-7",
      "product-6",
      "product-5",
      "product-4",
      "product-3"
    ]);
  });

  it("preserves compareAtPrice only when strictly greater than price", () => {
    const discounted = addRecentlyViewedItem(
      [],
      makeItem(1, { price: 300000, compareAtPrice: 400000 })
    );
    expect(discounted[0].compareAtPrice).toBe(400000);

    const notDiscounted = addRecentlyViewedItem(
      [],
      makeItem(2, { price: 300000, compareAtPrice: 300000 })
    );
    expect(notDiscounted[0].compareAtPrice).toBeUndefined();
  });
});

describe("recently viewed localStorage persistence", () => {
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

  it("pushes, reads with excludeSlug, dedupes, caps at 8, and clears under the expected key", () => {
    const store = stubStorage();

    expect(readRecentlyViewed()).toEqual([]);

    for (let i = 1; i <= 9; i++) {
      pushRecentlyViewed(makeItem(i));
    }

    const stored = readRecentlyViewed();
    expect(stored).toHaveLength(8);
    expect(stored[0].slug).toBe("product-9");
    expect(stored[7].slug).toBe("product-2");
    expect(store.has(RECENTLY_VIEWED_KEY)).toBe(true);

    // Exclude current slug case-insensitively without mutating storage
    const filtered = readRecentlyViewed("PRODUCT-9");
    expect(filtered).toHaveLength(7);
    expect(filtered.some((item) => item.slug === "product-9")).toBe(false);
    expect(readRecentlyViewed()).toHaveLength(8);

    // Re-pushing an existing item moves it to front without duplicating
    pushRecentlyViewed(makeItem(4));
    const reordered = readRecentlyViewed();
    expect(reordered).toHaveLength(8);
    expect(reordered[0].slug).toBe("product-4");

    clearRecentlyViewed();
    expect(readRecentlyViewed()).toEqual([]);
  });

  it("recovers cleanly from corrupt localStorage payloads and malformed rows", () => {
    const store = stubStorage(new Map([[RECENTLY_VIEWED_KEY, "{not-valid-json"]]));
    expect(readRecentlyViewed()).toEqual([]);

    store.set(RECENTLY_VIEWED_KEY, JSON.stringify({ bad: true }));
    expect(readRecentlyViewed()).toEqual([]);

    store.set(
      RECENTLY_VIEWED_KEY,
      JSON.stringify([
        null,
        { slug: "", name: "Bad", price: 100, image: "/a.jpg" },
        { slug: "good-slug", name: "Good Item", price: 250000, image: "/ok.jpg" },
        { slug: "bad-price", name: "NaN Price", price: "free", image: "/b.jpg" }
      ])
    );
    expect(readRecentlyViewed()).toEqual([
      {
        slug: "good-slug",
        name: "Good Item",
        price: 250000,
        image: "/ok.jpg"
      }
    ]);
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

    expect(readRecentlyViewed()).toEqual([]);
    expect(readRecentlyViewed("any-slug")).toEqual([]);
    expect(pushRecentlyViewed(makeItem(1)).map((item) => item.slug)).toEqual(["product-1"]);
    expect(() => clearRecentlyViewed()).not.toThrow();
  });

  it("maintains referentially stable snapshots and notifies useSyncExternalStore subscribers", () => {
    stubStorage();
    const listener = vi.fn();
    const unsubscribe = subscribeRecentlyViewed(listener);

    const snap1 = getRecentlyViewedSnapshot();
    const snap2 = getRecentlyViewedSnapshot();
    expect(snap1).toBe(snap2);

    pushRecentlyViewed(makeItem(1));
    expect(listener).toHaveBeenCalledTimes(1);

    const snap3 = getRecentlyViewedSnapshot();
    const snap4 = getRecentlyViewedSnapshot();
    expect(snap3).toBe(snap4);
    expect(snap3).toHaveLength(1);

    unsubscribe();
    clearRecentlyViewed();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
