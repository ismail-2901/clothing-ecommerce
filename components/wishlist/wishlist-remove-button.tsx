"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { useWishlist } from "@/components/wishlist/wishlist-provider";

/**
 * Removes a product from the wishlist via WishlistProvider (which fires DELETE /api/wishlist)
 * and refreshes server-rendered wishlist pages.
 */
export function WishlistRemoveButton({ productId }: { productId: string }) {
  const { removeItem } = useWishlist();
  const { toast } = useToast();
  const router = useRouter();

  function handleRemove() {
    removeItem(productId);
    toast({
      title: "Removed from wishlist",
      tone: "neutral"
    });
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleRemove}
      aria-label="Remove from wishlist"
      className="absolute right-2.5 top-2.5 flex h-11 w-11 min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-border bg-surface/95 text-danger shadow-sm transition-colors duration-[var(--dur-fast)] hover:bg-surface active:scale-[0.96]"
    >
      <Heart size={16} aria-hidden="true" className="fill-current" />
    </button>
  );
}
