"use client";

import type {} from "react/canary";
import { useMemo, useState, ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { QuickAddSheet } from "@/components/product/quick-add-sheet";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { useToast } from "@/components/ui/toast";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import type { CatalogProduct, CatalogVariant } from "@/features/catalog/data";
import {
  getAvailableSizes,
  getCardBadges,
  getCardColors,
  getSwatchColor,
  pickDefaultVariant
} from "@/lib/ui/product-card";
import { cn } from "@/lib/utils/cn";

const BLUR_DATA_URL =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/wAARCAAIAAoDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABgUE/8QAIRAAAQMEAgMAAAAAAAAAAAAAAQIDBAAFERIhMVH/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AmWa7Q2m1sNx2240OJbJKlDuWoAE89q1tJaNtKDMqbkvvEnBUtRJP61oooCVem0QcuH4NKKKAf//Z";

export type ProductCardProps = {
  product: CatalogProduct;
  priority?: boolean;
};

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const [hasOpenedSheet, setHasOpenedSheet] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const primaryVariant = useMemo(
    () => pickDefaultVariant(product.variants),
    [product.variants]
  );
  const badges = useMemo(() => getCardBadges(product), [product]);
  const colorSummary = useMemo(() => getCardColors(product.variants), [product.variants]);
  const availableSizes = useMemo(
    () => getAvailableSizes(product.variants),
    [product.variants]
  );

  const price = primaryVariant?.price ?? 0;
  const compareAtPrice = primaryVariant?.compareAtPrice;
  const isSoldOut = availableSizes.length === 0;
  const imageSrc = product.images[0]?.src || "/elaris-women.jpg";
  const imageAlt = product.images[0]?.alt || product.name;
  const rawSecondary = product.images[1]?.src;
  const secondarySrc = rawSecondary && rawSecondary !== imageSrc ? rawSecondary : null;

  const handleQuickAddVariant = (variant: CatalogVariant) => {
    if (variant.stock <= 0) return;

    addItem({
      sku: variant.sku,
      variantId: variant.id,
      productId: product.id,
      name: product.name,
      productName: product.name,
      productSlug: product.slug,
      size: variant.size,
      color: variant.color,
      price: variant.price,
      unitPrice: variant.price,
      quantity: 1,
      image: imageSrc,
      available: variant.stock > 0
    });

    toast({
      title: "Added to bag",
      description: `${product.name} · ${variant.color ? `${variant.color} / ` : ""}${variant.size}`,
      tone: "success"
    });
  };

  const openQuickAdd = () => {
    setHasOpenedSheet(true);
    setSheetOpen(true);
  };

  return (
    <article className="group flex flex-col">
      <div
        data-testid="product-card-media"
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-lg)] bg-muted"
      >
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View ${product.name}`}
          className="block h-full w-full"
        >
          <ViewTransition name={`product-img-${product.slug}`}>
            <div className="relative h-full w-full bg-muted">
              <Image
                src={imageSrc}
                alt={imageAlt}
                fill
                priority={priority}
                fetchPriority={priority ? "high" : undefined}
                placeholder="blur"
                blurDataURL={BLUR_DATA_URL}
                sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 25vw, (min-width: 640px) 45vw, 66vw"
                className={cn(
                  "object-cover object-top transition-[opacity,transform] duration-[var(--dur-slow)] ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
                  secondarySrc
                    ? "group-hover:scale-[1.03] group-hover:opacity-0"
                    : "group-hover:scale-[1.03]"
                )}
              />
              {secondarySrc && (
                <Image
                  src={secondarySrc}
                  alt=""
                  aria-hidden="true"
                  fill
                  loading="lazy"
                  sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 25vw, (min-width: 640px) 45vw, 66vw"
                  className="object-cover object-top opacity-0 transition-[opacity,transform] duration-[var(--dur-slow)] ease-[var(--ease-spring)] group-hover:scale-[1.03] group-hover:opacity-100 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              )}
            </div>
          </ViewTransition>
        </Link>

        {badges.length > 0 && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex max-w-[calc(100%-4rem)] flex-wrap gap-1.5">
            {badges.map((badge) => (
              <Badge key={badge.label} variant={badge.variant}>
                {badge.label}
              </Badge>
            ))}
          </div>
        )}

        <div className="absolute top-2 right-2 z-20">
          <WishlistButton
            productId={product.id}
            name={product.name}
            slug={product.slug}
            price={price}
            image={imageSrc}
            iconOnly
          />
        </div>

        <div
          data-testid="quick-add-desktop"
          role="group"
          aria-label={`Quick add size for ${product.name}`}
          className={cn(
            "glass-strong absolute inset-x-2.5 bottom-2.5 z-20 hidden rounded-[var(--radius-md)] p-1.5 lg:block",
            "pointer-events-none translate-y-2 opacity-0",
            "transition-[opacity,transform] duration-[var(--dur-base)] ease-[var(--ease-spring)] motion-reduce:transition-none motion-reduce:translate-y-0",
            "group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100",
            "group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100"
          )}
        >
          {availableSizes.length > 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {availableSizes.map(({ size, variant }) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => handleQuickAddVariant(variant)}
                  aria-label={`Quick add ${product.name} size ${size}`}
                  className={cn(
                    "inline-flex min-h-[45px] min-w-[45px] cursor-pointer items-center justify-center rounded-[var(--radius-sm)] px-2.5 text-xs font-semibold uppercase tracking-wide text-foreground",
                    "transition-colors duration-[var(--dur-fast)] hover:bg-foreground hover:text-background active:scale-95"
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          ) : (
            <p className="py-2.5 text-center text-xs font-medium text-muted-foreground">
              Sold out
            </p>
          )}
        </div>

        {!isSoldOut && (
          <button
            type="button"
            onClick={openQuickAdd}
            aria-label={`Quick add ${product.name}`}
            className={cn(
              "glass-subtle absolute right-2 bottom-2 z-20 inline-flex h-[45px] min-h-[45px] min-w-[45px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-foreground sm:px-3.5 lg:hidden",
              "transition-[transform,background-color] duration-[var(--dur-fast)] ease-[var(--ease-spring)] hover:bg-surface active:scale-95"
            )}
          >
            <Plus size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Quick add</span>
          </button>
        )}
      </div>

      <div className="mt-3 space-y-1.5">
        <p className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {product.category}
        </p>

        <Link
          href={`/products/${product.slug}`}
          className="block truncate text-sm font-medium text-foreground transition-colors hover:text-accent"
        >
          {product.name}
        </Link>

        <div className="pt-0.5">
          <Price amountMinor={price} compareAtMinor={compareAtPrice} size="sm" />
        </div>

        {colorSummary.visible.length > 0 && (
          <div className="flex items-center gap-1.5 pt-0.5">
            {colorSummary.visible.map((color) => (
              <span
                key={color.key}
                role="img"
                title={color.label}
                aria-label={color.label}
                className="h-3 w-3 shrink-0 rounded-full border border-border-strong/60"
                style={{ backgroundColor: getSwatchColor(color.label) }}
              />
            ))}
            {colorSummary.overflow > 0 && (
              <span
                aria-label={`${colorSummary.overflow} more color options`}
                className="tabular text-[11px] font-medium text-muted-foreground"
              >
                +{colorSummary.overflow}
              </span>
            )}
          </div>
        )}
      </div>

      {hasOpenedSheet && (
        <QuickAddSheet product={product} open={sheetOpen} onOpenChange={setSheetOpen} />
      )}
    </article>
  );
}
