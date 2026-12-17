"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Price } from "@/components/ui/price";
import { QtyStepper } from "@/components/ui/qty-stepper";
import type { CartItem } from "@/features/cart/cart";
import { cn } from "@/lib/utils/cn";

export type CartItemRowProps = {
  item: CartItem;
  onUpdateQuantity: (idOrSku: string, quantity: number) => void;
  onRemove: (idOrSku: string) => void;
  onSaveForLater?: (item: CartItem) => void;
  onNavigate?: () => void;
  compact?: boolean;
  maxQty?: number;
};

export function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove,
  onSaveForLater,
  onNavigate,
  compact = false,
  maxQty = 99
}: CartItemRowProps) {
  const itemKey = item.id || item.sku;
  const unitPrice = item.unitPrice ?? item.price;
  const lineTotal = unitPrice * item.quantity;
  const variantLabel = [
    item.color ? item.color.charAt(0).toUpperCase() + item.color.slice(1) : "",
    item.size ? item.size.toUpperCase() : ""
  ]
    .filter(Boolean)
    .join(" · ");
  const accessibleName = variantLabel ? `${item.name} (${variantLabel})` : item.name;
  const productHref = item.productSlug ? `/products/${item.productSlug}` : null;

  const handleQuantityChange = (next: number) => {
    if (next !== item.quantity) {
      onUpdateQuantity(itemKey, next);
    }
  };

  const thumbnail = (
    <div
      className={cn(
        "relative aspect-[4/5] shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-border bg-muted",
        compact ? "w-[72px]" : "w-20 sm:w-24"
      )}
    >
      {item.image ? (
        <Image
          src={item.image}
          alt={productHref ? "" : item.name}
          fill
          className="object-cover object-top"
          sizes={compact ? "72px" : "(min-width: 640px) 96px, 80px"}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground">
          <ShoppingBag size={20} aria-hidden="true" />
        </div>
      )}
    </div>
  );

  return (
    <article
      data-testid="cart-item-row"
      className={cn(
        "rounded-[var(--radius-md)] border border-border bg-surface",
        compact ? "space-y-3 p-3.5" : "space-y-3.5 p-4 sm:p-5"
      )}
    >
      <div className="flex items-start gap-3.5 sm:gap-4">
        {productHref ? (
          <Link
            href={productHref}
            onClick={onNavigate}
            aria-hidden="true"
            tabIndex={-1}
            className="shrink-0 rounded-[var(--radius-sm)]"
          >
            {thumbnail}
          </Link>
        ) : (
          thumbnail
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              {productHref ? (
                <Link
                  href={productHref}
                  onClick={onNavigate}
                  className={cn(
                    "block font-medium leading-snug text-foreground line-clamp-2 transition-colors hover:text-accent",
                    compact ? "text-sm" : "text-sm sm:text-base"
                  )}
                >
                  {item.name}
                </Link>
              ) : (
                <h3
                  className={cn(
                    "font-medium leading-snug text-foreground line-clamp-2",
                    compact ? "text-sm" : "text-sm sm:text-base"
                  )}
                >
                  {item.name}
                </h3>
              )}

              {variantLabel && (
                <p className="text-xs text-muted-foreground">{variantLabel}</p>
              )}
            </div>

            <IconButton
              label={`Remove ${accessibleName}`}
              variant="ghost"
              size="sm"
              onClick={() => onRemove(itemKey)}
              className="-mt-1.5 -mr-1.5 text-muted-foreground hover:text-danger"
            >
              <Trash2 size={16} aria-hidden="true" />
            </IconButton>
          </div>

          {!compact && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-xs text-muted-foreground">Unit price:</span>
              <Price amountMinor={unitPrice} size="sm" />
              {item.available === false ? (
                <Badge variant="danger">Unavailable</Badge>
              ) : (
                <Badge variant="success">In stock</Badge>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <QtyStepper
            value={item.quantity}
            min={1}
            max={Math.max(maxQty, item.quantity)}
            label={`Quantity for ${accessibleName}`}
            onChange={handleQuantityChange}
          />
          {!compact && onSaveForLater && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onSaveForLater(item)}
              className="min-h-[44px] px-3 text-xs text-muted-foreground hover:text-foreground"
            >
              <Heart size={14} aria-hidden="true" />
              <span>Save for later</span>
            </Button>
          )}
        </div>

        <div className="ml-auto text-right">
          {!compact && item.quantity > 1 && (
            <p className="text-[11px] text-muted-foreground">Line total</p>
          )}
          <Price amountMinor={lineTotal} size={compact ? "sm" : "md"} />
        </div>
      </div>
    </article>
  );
}
