"use client";

import Link from "next/link";
import { ArrowRight, Heart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Price } from "@/components/ui/price";
import { useToast } from "@/components/ui/toast";
import { useWishlist } from "@/components/wishlist/wishlist-provider";

export function WishlistPreview() {
  const { items, removeItem } = useWishlist();
  const { toast } = useToast();

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Your wishlist is empty"
        description="Save garments you love from the collection to revisit and add them to your bag anytime."
        action={
          <Button asChild variant="primary" size="md">
            <Link href="/shop">
              <span>Explore collection</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </Button>
        }
        className="mt-6"
      />
    );
  }

  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {items.map((item) => (
        <div
          key={item.productId}
          className="flex items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 shadow-sm"
        >
          <div className="min-w-0 space-y-1">
            {item.slug ? (
              <Link
                href={`/products/${item.slug}`}
                className="block truncate text-sm font-semibold text-foreground hover:underline"
              >
                {item.name || "Saved piece"}
              </Link>
            ) : (
              <p className="truncate text-sm font-semibold text-foreground">
                {item.name || "Saved piece"}
              </p>
            )}
            {item.price > 0 && <Price amountMinor={item.price} size="sm" />}
          </div>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => {
              removeItem(item.productId);
              toast({ title: "Removed from wishlist", tone: "neutral" });
            }}
            aria-label={`Remove ${item.name || "item"} from wishlist`}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Remove</span>
          </Button>
        </div>
      ))}
    </div>
  );
}
