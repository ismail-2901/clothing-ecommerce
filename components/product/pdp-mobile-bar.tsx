"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { cn } from "@/lib/utils/cn";

export type PdpMobileBarProps = {
  productName: string;
  variantSummary?: string;
  priceMinor: number;
  compareAtMinor?: number;
  canAdd: boolean;
  onAddToBag: () => void;
};

export function PdpMobileBar({
  productName,
  variantSummary,
  priceMinor,
  compareAtMinor,
  canAdd,
  onAddToBag
}: PdpMobileBarProps) {
  const { isDrawerOpen } = useCart();

  return (
    <div
      data-testid="pdp-mobile-bar"
      role="region"
      aria-label="Quick purchase bar"
      className={cn(
        "glass-strong fixed inset-x-0 bottom-0 border-x-0 border-b-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden",
        isDrawerOpen ? "z-30" : "z-[55]"
      )}
    >
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-xs text-muted-foreground">
            {variantSummary || productName}
          </p>
          <Price amountMinor={priceMinor} compareAtMinor={compareAtMinor} size="md" />
        </div>

        <Button
          variant="primary"
          size="md"
          disabled={!canAdd}
          onClick={onAddToBag}
          className="shrink-0 px-5"
        >
          <ShoppingBag size={17} aria-hidden="true" />
          <span>{canAdd ? "Add to bag" : "Out of stock"}</span>
        </Button>
      </div>
    </div>
  );
}
