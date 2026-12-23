"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { useWishlist } from "@/components/wishlist/wishlist-provider";

export async function removeWishlistProduct({
  productId,
  fetcher,
  onLocalRemove,
  onSuccess,
  onError
}: {
  productId: string;
  fetcher: (url: string, init: RequestInit) => Promise<{ ok: boolean }>;
  onLocalRemove: (id: string) => void;
  onSuccess: () => void;
  onError: () => void;
}): Promise<boolean> {
  try {
    const res = await fetcher("/api/wishlist", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId })
    });
    if (!res.ok) {
      onError();
      return false;
    }
    onLocalRemove(productId);
    onSuccess();
    return true;
  } catch {
    onError();
    return false;
  }
}

/**
 * Awaits DELETE /api/wishlist before updating client wishlist context,
 * announcing success, and refreshing server-rendered wishlist pages.
 */
export function WishlistRemoveButton({ productId }: { productId: string }) {
  const { removeItem } = useWishlist();
  const { toast } = useToast();
  const router = useRouter();
  const [removing, setRemoving] = useState(false);

  async function handleRemove() {
    if (removing) return;
    setRemoving(true);

    const ok = await removeWishlistProduct({
      productId,
      fetcher: (url, init) => fetch(url, init),
      onLocalRemove: (id) => removeItem(id, { skipRemote: true }),
      onSuccess: () => {
        toast({
          title: "Removed from wishlist",
          tone: "neutral"
        });
        router.refresh();
      },
      onError: () => {
        toast({
          title: "Could not remove item",
          description: "Please try again.",
          tone: "danger"
        });
      }
    });

    if (!ok) {
      setRemoving(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleRemove}
      disabled={removing}
      aria-busy={removing || undefined}
      aria-label="Remove from wishlist"
      className="absolute right-2.5 top-2.5 flex h-11 w-11 min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-border bg-surface/95 text-danger shadow-sm transition-colors duration-[var(--dur-fast)] hover:bg-surface active:scale-[0.96] disabled:pointer-events-none disabled:opacity-60"
    >
      {removing ? (
        <Spinner size="sm" />
      ) : (
        <Heart size={16} aria-hidden="true" className="fill-current" />
      )}
    </button>
  );
}
