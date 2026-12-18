"use client";

import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { cn } from "@/lib/utils/cn";

const emptySubscribe = () => () => {};

export type WishlistButtonProps = {
  productId: string;
  name: string;
  slug: string;
  price: number;
  image?: string;
  variant?: "card" | "detail";
  iconOnly?: boolean;
  className?: string;
};

export function WishlistButton({
  productId,
  name,
  slug,
  price,
  image,
  variant,
  iconOnly = false,
  className
}: WishlistButtonProps) {
  const { isSaved, toggleItem } = useWishlist();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const saved = mounted ? isSaved(productId) : false;

  const handleToggle = () => {
    toggleItem({
      productId,
      slug,
      name,
      price,
      image: image ?? ""
    });
  };

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
        className={cn(
          "glass-subtle inline-flex h-[45px] w-[45px] min-h-[45px] min-w-[45px] shrink-0 cursor-pointer items-center justify-center rounded-full select-none",
          "transition-[transform,background-color,color] duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
          "hover:bg-surface active:scale-95",
          className
        )}
      >
        <Heart
          aria-hidden="true"
          size={17}
          fill={saved ? "currentColor" : "none"}
          className={saved ? "text-accent" : "text-foreground"}
        />
      </button>
    );
  }

  return (
    <Button
      variant={saved ? "secondary" : "outline"}
      size={variant === "detail" ? "lg" : "sm"}
      onClick={handleToggle}
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
      className={className}
    >
      <Heart aria-hidden="true" size={18} fill={saved ? "currentColor" : "none"} />
      <span>{saved ? "Saved" : "Wishlist"}</span>
    </Button>
  );
}
