"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Check, RotateCcw, Ruler, Share2, ShoppingBag, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { Price } from "@/components/ui/price";
import { QtyStepper } from "@/components/ui/qty-stepper";
import { Rating } from "@/components/ui/rating";
import { useToast } from "@/components/ui/toast";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { storeConfig, storePolicies } from "@/config/store";
import type { CatalogProduct, CatalogVariant, ProductReviewSummary } from "@/features/catalog/data";
import {
  getAllSizes,
  getCardColors,
  getDiscountPercent,
  getSwatchColor,
  resolveVariantForSelection
} from "@/lib/ui/product-card";
import { cn } from "@/lib/utils/cn";

const emptySubscribe = () => () => {};

function addBusinessDays(start: Date, days: number): Date {
  const d = new Date(start.getTime());
  for (let added = 0; added < days; ) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 5) added += 1;
  }
  return d;
}

function getDeliveryDateRangeSnapshot(): string {
  const m = storePolicies.shipping.standardDeliveryRange.match(/(\d+)\D+(\d+)/);
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: storeConfig.businessTimezone,
    month: "short",
    day: "numeric"
  });
  return `${fmt.format(addBusinessDays(now, m ? Number(m[1]) : 2))} – ${fmt.format(addBusinessDays(now, m ? Number(m[2]) : 5))}`;
}

export type PdpBuyBoxProps = {
  product: CatalogProduct;
  reviewSummary?: ProductReviewSummary;
  selectedColor: string;
  selectedSize: string;
  activeVariant?: CatalogVariant;
  priceVariant?: CatalogVariant;
  quantity: number;
  primaryImage: string;
  onSelectColor: (color: string) => void;
  onSelectSize: (size: string) => void;
  onQuantityChange: (nextQty: number) => void;
  onOpenSizeGuide: () => void;
  onJumpToReviews: () => void;
  onAddToBag: () => void;
  onExpressCheckout: () => void;
};

export function PdpBuyBox({
  product,
  reviewSummary,
  selectedColor,
  selectedSize,
  activeVariant,
  priceVariant,
  quantity,
  primaryImage,
  onSelectColor,
  onSelectSize,
  onQuantityChange,
  onOpenSizeGuide,
  onJumpToReviews,
  onAddToBag,
  onExpressCheckout
}: PdpBuyBoxProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const estimatedWindow = useSyncExternalStore(
    emptySubscribe,
    getDeliveryDateRangeSnapshot,
    () => null
  );

  const colors = useMemo(() => getCardColors(product.variants).all, [product.variants]);
  const sizes = useMemo(() => getAllSizes(product.variants), [product.variants]);
  const hasColors = colors.length > 0;

  const price = priceVariant?.price ?? 0;
  const compareAtPrice = priceVariant?.compareAtPrice;
  const discountPct = getDiscountPercent(priceVariant);
  const activeStock = activeVariant?.stock ?? 0;
  const canAdd = Boolean(activeVariant && activeStock > 0);

  const breadcrumbs = useMemo<BreadcrumbItem[]>(
    () => [
      { label: "Home", href: "/" },
      { label: "Shop", href: "/shop" },
      ...(product.category
        ? [
            {
              label: product.category,
              href: `/shop?category=${encodeURIComponent(product.categorySlug || product.category.toLowerCase())}`
            }
          ]
        : []),
      { label: product.name }
    ],
    [product.category, product.categorySlug, product.name]
  );

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    try {
      if (!window.navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await window.navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast({ title: "Link copied", description: "Product link copied to your clipboard.", tone: "neutral" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Copy unavailable", description: "Share the URL directly from your address bar.", tone: "neutral" });
    }
  };

  return (
    <div data-testid="pdp-buy-box" className="space-y-6 lg:sticky lg:top-24 lg:self-start">
      <div className="space-y-3">
        <Breadcrumbs items={breadcrumbs} className="text-xs" />

        {(product.collection || (discountPct && discountPct > 0)) && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {product.collection && <Badge variant="neutral">{product.collection}</Badge>}
            {discountPct && discountPct > 0 && (
              <Badge variant="accent" className="tabular">-{discountPct}%</Badge>
            )}
          </div>
        )}

        <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem] lg:text-[2.75rem]">
          {product.name}
        </h1>

        <button
          type="button"
          onClick={onJumpToReviews}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <Rating
            value={reviewSummary?.totalCount ? reviewSummary.averageRating : 0}
            count={reviewSummary?.totalCount || undefined}
          />
          <span className="underline underline-offset-4">
            {reviewSummary?.totalCount
              ? `Read ${reviewSummary.totalCount === 1 ? "review" : "reviews"}`
              : "No reviews yet"}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-3 pt-0.5">
          <Price amountMinor={price} compareAtMinor={compareAtPrice} size="lg" />
          <div data-testid="pdp-stock-status" aria-live="polite">
            {activeStock <= 0 ? (
              <Badge variant="danger">Out of stock</Badge>
            ) : activeStock <= 4 ? (
              <Badge variant="warning" className="tabular">Only {activeStock} left</Badge>
            ) : (
              <Badge variant="success">In stock</Badge>
            )}
          </div>
        </div>

        {product.description && (
          <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
        )}
      </div>

      {hasColors && (
        <div className="space-y-2.5 border-t border-border pt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Color:{" "}
            <span className="font-medium normal-case tracking-normal text-foreground">{selectedColor}</span>
          </p>
          <div role="group" aria-label="Select color" className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const isSelected = selectedColor.trim().toLowerCase() === color.key;
              const colorInStock = product.variants.some(
                (v) => v.color.trim().toLowerCase() === color.key && v.stock > 0
              );
              const label = colorInStock ? color.label : `${color.label} (out of stock)`;
              return (
                <button
                  key={color.key}
                  type="button"
                  onClick={() => onSelectColor(color.label)}
                  aria-pressed={isSelected}
                  aria-label={`Select color ${label}`}
                  title={label}
                  className={cn(
                    "relative inline-flex h-11 w-11 min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border transition-[border-color] duration-[var(--dur-fast)]",
                    isSelected
                      ? "border-foreground bg-surface ring-1 ring-foreground"
                      : "border-border bg-surface hover:border-border-strong"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn("h-7 w-7 rounded-full border border-border-strong/60", !colorInStock && "opacity-45")}
                    style={{ backgroundColor: getSwatchColor(color.label) }}
                  />
                  {!colorInStock && (
                    <span aria-hidden="true" className="pointer-events-none absolute h-[1.5px] w-7 -rotate-45 bg-foreground/70" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sizes.length > 0 && (
        <div className="space-y-2.5 border-t border-border pt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Size:{" "}
              <span className="font-medium normal-case tracking-normal text-foreground">{selectedSize}</span>
            </p>
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-accent"
            >
              <Ruler size={15} aria-hidden="true" />
              <span>Size guide</span>
            </button>
          </div>

          <div role="group" aria-label="Select size" className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const variantForSize = hasColors
                ? resolveVariantForSelection(product.variants, selectedColor, size)
                : product.variants.find((v) => v.size.trim().toLowerCase() === size.trim().toLowerCase());
              const stock = variantForSize?.stock ?? 0;
              const outOfStock = stock <= 0;
              const isSelected = selectedSize.trim().toLowerCase() === size.trim().toLowerCase();
              const ariaLabel = outOfStock
                ? `Size ${size}, out of stock`
                : stock <= 4
                  ? `Size ${size}, only ${stock} left`
                  : `Size ${size}`;
              return (
                <Chip
                  key={size}
                  selected={isSelected}
                  disabled={outOfStock}
                  onClick={() => onSelectSize(size)}
                  title={outOfStock ? "Out of stock" : undefined}
                  aria-label={ariaLabel}
                  className={cn("min-h-[44px]", outOfStock && "line-through")}
                >
                  {size}
                </Chip>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-3 border-t border-border pt-5">
        <div className="flex items-center gap-3">
          <QtyStepper value={quantity} min={1} max={Math.max(1, activeStock)} onChange={onQuantityChange} />
          <Button
            variant="primary"
            size="lg"
            disabled={!canAdd}
            onClick={onAddToBag}
            className="min-w-0 flex-1 px-4 sm:px-7"
          >
            <ShoppingBag size={18} aria-hidden="true" />
            <span>{canAdd ? "Add to bag" : "Out of stock"}</span>
          </Button>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Button variant="secondary" size="lg" disabled={!canAdd} onClick={onExpressCheckout} className="w-full sm:flex-1">
            Express checkout
          </Button>
          <div className="flex items-center gap-2.5">
            <WishlistButton
              productId={product.id}
              name={product.name}
              slug={product.slug}
              price={price}
              image={primaryImage}
              variant="detail"
              className="flex-1 sm:flex-initial"
            />
            <IconButton variant="outline" size="md" label={copied ? "Link copied" : "Share product"} onClick={handleShare}>
              {copied ? <Check size={18} aria-hidden="true" className="text-success" /> : <Share2 size={18} aria-hidden="true" />}
            </IconButton>
          </div>
        </div>
      </div>

      {/* Delivery Estimate & Policy Trust Cards */}
      <div className="grid grid-cols-1 gap-3 border-t border-border pt-5 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-border bg-surface p-3.5">
          <Truck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-foreground" />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-semibold text-foreground">Complimentary Delivery</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {storePolicies.shipping.freeDeliveryText}
            </p>
            <p className="tabular text-xs font-medium text-foreground">
              {estimatedWindow
                ? `Est. arrival: ${estimatedWindow}`
                : `Dhaka ${storePolicies.shipping.dhakaDays} · Nationwide ${storePolicies.shipping.outsideDhakaDays}`}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-border bg-surface p-3.5">
          <RotateCcw size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-foreground" />
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-semibold text-foreground">Easy Returns</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {storePolicies.returns.description} · Refunds in {storePolicies.returns.refundDays}
            </p>
            <p className="text-xs text-muted-foreground">
              Same-day dispatch before {storePolicies.shipping.dispatchCutoff}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
