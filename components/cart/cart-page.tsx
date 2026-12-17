"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { CartItemRow } from "@/components/cart/cart-item-row";
import { CartOrderSummary } from "@/components/cart/cart-order-summary";
import { useCart } from "@/components/cart/cart-provider";
import { FreeShippingBar } from "@/components/cart/free-shipping-bar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import type { CartItem } from "@/features/cart/cart";

const emptySubscribe = () => () => {};

const CART_BREADCRUMBS = [
  { label: "Home", href: "/" },
  { label: "Shopping Bag" }
];

export function CartPageContent() {
  const { items, itemCount, summary, updateQuantity, removeItem } = useCart();
  const wishlist = useWishlist();
  const { toast } = useToast();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const handleRemoveItem = (idOrSku: string) => {
    const target = items.find((item) => item.id === idOrSku || item.sku === idOrSku);
    removeItem(idOrSku);
    if (target) {
      toast({ title: "Removed from bag", description: target.name, tone: "neutral" });
    }
  };

  const handleSaveForLater = (item: CartItem) => {
    const key = item.id || item.sku;
    wishlist.addItem({
      productId: item.productId || key,
      name: item.name,
      price: item.unitPrice ?? item.price,
      image: item.image,
      slug: item.productSlug || ""
    });
    removeItem(key);
    toast({
      title: "Saved for later",
      description: `${item.name} moved to your wishlist.`,
      tone: "neutral"
    });
  };

  if (!mounted) {
    return (
      <div className="container-shell space-y-8 py-8 sm:py-12">
        <Breadcrumbs items={CART_BREADCRUMBS} className="text-xs" />
        <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
          Shopping Bag
        </h1>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <Skeleton className="h-20 w-full rounded-[var(--radius-md)]" />
            <Skeleton className="h-44 w-full rounded-[var(--radius-md)]" />
          </div>
          <Skeleton className="h-80 w-full rounded-[var(--radius-lg)]" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-shell space-y-8 py-8 sm:py-12">
        <div className="space-y-3 border-b border-border pb-6">
          <Breadcrumbs items={CART_BREADCRUMBS} className="text-xs" />
          <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
            Shopping Bag
          </h1>
        </div>

        <EmptyState
          icon={ShoppingBag}
          title="Your shopping bag is empty"
          description="Explore our curated wardrobe essentials crafted with breathable fabrics and enduring tailoring."
          action={
            <Button asChild variant="primary" size="lg">
              <Link href="/shop">
                <span>Shop collection</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Button>
          }
          className="py-16"
        />
      </div>
    );
  }

  return (
    <div className="container-shell space-y-8 py-8 sm:py-12">
      <header className="space-y-3 border-b border-border pb-6">
        <Breadcrumbs items={CART_BREADCRUMBS} className="text-xs" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
              Shopping Bag
            </h1>
            <Badge variant="neutral" className="tabular">
              {itemCount} {itemCount === 1 ? "piece" : "pieces"}
            </Badge>
          </div>

          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            <span>Continue shopping</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section aria-label="Items in your bag" className="min-w-0 space-y-4">
          <FreeShippingBar subtotalMinor={summary.subtotal} />

          <div className="space-y-4">
            {items.map((item) => (
              <CartItemRow
                key={item.id || item.sku}
                item={item}
                onUpdateQuantity={updateQuantity}
                onRemove={handleRemoveItem}
                onSaveForLater={handleSaveForLater}
              />
            ))}
          </div>
        </section>

        <CartOrderSummary
          itemCount={itemCount}
          subtotal={summary.subtotal}
          shippingFee={summary.shippingFee}
          grandTotal={summary.grandTotal}
        />
      </div>
    </div>
  );
}
