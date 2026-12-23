"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { CartItemRow } from "@/components/cart/cart-item-row";
import { useCart } from "@/components/cart/cart-provider";
import { FreeShippingBar } from "@/components/cart/free-shipping-bar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Price } from "@/components/ui/price";
import { Sheet } from "@/components/ui/sheet";

const emptySubscribe = () => () => {};

export function CartDrawer() {
  const {
    items,
    itemCount,
    summary,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    updateQuantity,
    removeItem
  } = useCart();

  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (isDrawerOpen) {
        closeDrawer();
      }
    }
  }, [pathname, isDrawerOpen, closeDrawer]);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const displayItems = mounted ? items : [];
  const displayCount = mounted ? itemCount : 0;
  const displaySubtotal = mounted ? summary.subtotal : 0;

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      openDrawer();
    } else {
      closeDrawer();
    }
  };

  return (
    <Sheet
      open={isDrawerOpen}
      onOpenChange={handleOpenChange}
      side="auto"
      title="Your Shopping Bag"
      description={
        displayCount > 0
          ? `${displayCount} ${displayCount === 1 ? "piece" : "pieces"} ready for checkout`
          : undefined
      }
      footer={
        displayItems.length > 0 ? (
          <div className="w-full space-y-3.5">
            <div className="space-y-1">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Subtotal
                </span>
                <span data-testid="cart-drawer-subtotal">
                  <Price amountMinor={displaySubtotal} size="lg" />
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Shipping and promo codes calculated at checkout.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button asChild variant="primary" size="lg" className="w-full">
                <Link href="/checkout" onClick={closeDrawer}>
                  <span>Checkout</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="md" className="w-full min-h-[44px]">
                <Link href="/cart" onClick={closeDrawer}>
                  View bag
                </Link>
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {displayItems.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping bag is empty"
          description="Explore curated wardrobe essentials crafted with breathable fabrics and refined tailoring."
          action={
            <Button asChild variant="primary" size="md" className="min-h-[44px]">
              <Link href="/shop" onClick={closeDrawer}>
                <span>Explore collection</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Button>
          }
          className="my-4"
        />
      ) : (
        <div className="space-y-4">
          <FreeShippingBar subtotalMinor={displaySubtotal} />

          <section className="space-y-3" aria-label="Items in your bag">
            {displayItems.map((item) => (
              <CartItemRow
                key={item.id || item.sku}
                item={item}
                compact
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
                onNavigate={closeDrawer}
              />
            ))}
          </section>
        </div>
      )}
    </Sheet>
  );
}
