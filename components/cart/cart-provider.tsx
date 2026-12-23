"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import {
  addCartItem,
  calculateCartSummary,
  normalizeCartItem,
  type CartItem,
  type CartItemInput
} from "@/features/cart/cart";
import type { PricingResult } from "@/features/pricing/pricing";
import { storePolicies } from "@/config/store";

const STORAGE_KEY = "elaris-cart-v1";

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  summary: PricingResult;
  addItem: (item: CartItemInput) => Promise<void> | void;
  updateQuantity: (idOrSku: string, quantity: number) => Promise<void> | void;
  removeItem: (idOrSku: string) => Promise<void> | void;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
  // Cart drawer
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
};


const CartContext = createContext<CartContextValue | undefined>(undefined);

function mapApiItemToCartItem(apiItem: any): CartItem {
  return {
    id: apiItem.id,
    variantId: apiItem.variantId,
    sku: apiItem.sku,
    productId: apiItem.productId,
    name: apiItem.name || apiItem.productName || "",
    productName: apiItem.productName || apiItem.name || "",
    productSlug: apiItem.productSlug,
    size: apiItem.size,
    color: apiItem.color,
    price: apiItem.unitPrice,
    unitPrice: apiItem.unitPrice,
    quantity: apiItem.quantity,
    lineTotal: apiItem.lineTotal,
    image: apiItem.image ?? undefined,
    available: apiItem.available ?? true
  };
}

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => normalizeCartItem(item as CartItemInput))
      .filter((item) => (item.sku || item.variantId) && item.productId && item.name);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const mutationEpochRef = useRef(0);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);


  const refreshCart = useCallback(async () => {
    const epochAtStart = mutationEpochRef.current;
    try {
      const res = await fetch("/api/cart");
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as { items?: unknown[] } | null;
        if (epochAtStart !== mutationEpochRef.current) return;
        if (Array.isArray(data?.items)) {
          setItems(data.items.map(mapApiItemToCartItem));
        }
      }
    } catch (err) {
      console.error("Failed to load server cart:", err);
    }
  }, []);

  // Authoritative DB cart on mount — deferred 200ms so localStorage paints first
  useEffect(() => {
    const t = setTimeout(() => { refreshCart(); }, 200);
    return () => clearTimeout(t);
  }, [refreshCart]);

  // Sync to localStorage as optimistic UI cache
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items]);

  const addItem = useCallback(
    async (item: CartItemInput) => {
      const epoch = ++mutationEpochRef.current;
      // Optimistic update
      const normalized = normalizeCartItem(item);
      setItems((current) => addCartItem(current, normalized));
      // Open the cart drawer immediately after adding
      setIsDrawerOpen(true);

      // Server DB synchronization
      if (item.variantId) {
        try {
          const res = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              variantId: item.variantId,
              quantity: Number(item.quantity) || 1
            })
          });

          if (res.ok) {
            const data = (await res.json().catch(() => null)) as { items?: unknown[] } | null;
            if (epoch === mutationEpochRef.current && Array.isArray(data?.items)) {
              setItems(data.items.map(mapApiItemToCartItem));
            }
          } else if (epoch === mutationEpochRef.current) {
            await refreshCart();
          }
        } catch (err) {
          console.error("Failed to add item to DB cart:", err);
          if (epoch === mutationEpochRef.current) await refreshCart();
        }
      }
    },
    [refreshCart]
  );


  const updateQuantity = useCallback(
    async (idOrSku: string, quantity: number) => {
      const epoch = ++mutationEpochRef.current;
      // BUG-06 fix: resolve the target BEFORE the optimistic setItems call.
      // Reading `items` after setItems may capture a stale snapshot since
      // setState is batched/async. Reading it here gives the value at call time.
      const target = items.find((item) => item.id === idOrSku || item.sku === idOrSku);
      const cartItemId = target?.id || (idOrSku.length > 20 ? idOrSku : undefined);

      // Optimistic update
      setItems((current) => {
        if (!Number.isInteger(quantity) || quantity <= 0) {
          return current.filter((item) => item.id !== idOrSku && item.sku !== idOrSku);
        }

        return current.map((item) =>
          item.id === idOrSku || item.sku === idOrSku ? { ...item, quantity } : item
        );
      });

      if (cartItemId) {
        try {
          const res = await fetch("/api/cart", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cartItemId, quantity })
          });

          if (res.ok) {
            const data = (await res.json().catch(() => null)) as { items?: unknown[] } | null;
            if (epoch === mutationEpochRef.current && Array.isArray(data?.items)) {
              setItems(data.items.map(mapApiItemToCartItem));
            }
          } else if (epoch === mutationEpochRef.current) {
            await refreshCart();
          }
        } catch (err) {
          console.error("Failed to update item quantity in DB cart:", err);
          if (epoch === mutationEpochRef.current) await refreshCart();
        }
      }
    },
    [items, refreshCart]
  );

  const removeItem = useCallback(
    async (idOrSku: string) => {
      const epoch = ++mutationEpochRef.current;
      const target = items.find((item) => item.id === idOrSku || item.sku === idOrSku);
      const cartItemId = target?.id || (idOrSku.length > 20 ? idOrSku : undefined);

      // Optimistic remove
      setItems((current) => current.filter((item) => item.id !== idOrSku && item.sku !== idOrSku));

      if (cartItemId) {
        try {
          const res = await fetch("/api/cart", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cartItemId })
          });

          if (res.ok) {
            const data = (await res.json().catch(() => null)) as { items?: unknown[] } | null;
            if (epoch === mutationEpochRef.current && Array.isArray(data?.items)) {
              setItems(data.items.map(mapApiItemToCartItem));
            }
          } else if (epoch === mutationEpochRef.current) {
            await refreshCart();
          }
        } catch (err) {
          console.error("Failed to remove item from DB cart:", err);
          if (epoch === mutationEpochRef.current) await refreshCart();
        }
      }
    },
    [items, refreshCart]
  );

  const clearCart = useCallback(async () => {
    mutationEpochRef.current += 1;
    // BUG-16 fix: clear local state first (optimistic), then sync to DB.
    // Previously only cleared localStorage — DB cart survived and came back on next mount.
    setItems([]);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    try {
      await fetch("/api/cart/clear", { method: "POST" });
    } catch (err) {
      console.error("Failed to clear server cart:", err);
    }
  }, []);

  const summary = useMemo(() => {
    const subtotal = items.reduce(
      (total, item) => total + (item.unitPrice ?? item.price) * item.quantity,
      0
    );
    // free shipping threshold in minor units (paisa): 3000 * 100 = 300000
    const thresholdMinor = storePolicies.shipping.freeThreshold * 100;
    const isFree = subtotal >= thresholdMinor;
    const shippingFee = items.length > 0 && !isFree ? storePolicies.shipping.insideDhakaFee * 100 : 0;

    return calculateCartSummary({
      items,
      shippingFee
    });
  }, [items]);

  const itemCount = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      summary,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshCart,
      isDrawerOpen,
      openDrawer,
      closeDrawer
    }),
    [addItem, clearCart, closeDrawer, isDrawerOpen, itemCount, items, openDrawer, refreshCart, removeItem, summary, updateQuantity]
  );


  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
