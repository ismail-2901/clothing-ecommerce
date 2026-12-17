"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Price } from "@/components/ui/price";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import type { CatalogProduct } from "@/features/catalog/data";
import {
  getAllSizes,
  getCardColors,
  getSwatchColor,
  pickDefaultVariant,
  resolveVariantForSelection
} from "@/lib/ui/product-card";

export type QuickAddSheetProps = {
  product: CatalogProduct;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function QuickAddSheet({ product, open, onOpenChange }: QuickAddSheetProps) {
  const { addItem } = useCart();
  const { toast } = useToast();

  const defaultVariant = useMemo(
    () => pickDefaultVariant(product.variants),
    [product.variants]
  );
  const colors = useMemo(() => getCardColors(product.variants).all, [product.variants]);
  const sizes = useMemo(() => getAllSizes(product.variants), [product.variants]);

  const [selectedColor, setSelectedColor] = useState<string>(
    () => defaultVariant?.color ?? colors[0]?.label ?? ""
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    () => defaultVariant?.size ?? sizes[0] ?? ""
  );

  const activeVariant =
    resolveVariantForSelection(product.variants, selectedColor, selectedSize) ??
    defaultVariant ??
    product.variants[0];

  const primaryImage = product.images[0]?.src || "/elaris-women.jpg";
  const primaryAlt = product.images[0]?.alt || product.name;
  const price = activeVariant?.price ?? 0;
  const compareAtPrice = activeVariant?.compareAtPrice;
  const stock = activeVariant?.stock ?? 0;
  const canAdd = Boolean(activeVariant && stock > 0);

  const handleSelectColor = (nextColor: string) => {
    setSelectedColor(nextColor);
    const matchingCurrent = resolveVariantForSelection(
      product.variants,
      nextColor,
      selectedSize
    );
    if (!matchingCurrent || matchingCurrent.stock <= 0) {
      const firstAvailable = product.variants.find(
        (v) =>
          v.color.trim().toLowerCase() === nextColor.trim().toLowerCase() && v.stock > 0
      );
      if (firstAvailable) {
        setSelectedSize(firstAvailable.size);
      }
    }
  };

  const handleAddToBag = () => {
    if (!activeVariant || activeVariant.stock <= 0) return;

    addItem({
      sku: activeVariant.sku,
      variantId: activeVariant.id,
      productId: product.id,
      name: product.name,
      productName: product.name,
      productSlug: product.slug,
      size: activeVariant.size,
      color: activeVariant.color,
      price: activeVariant.price,
      unitPrice: activeVariant.price,
      quantity: 1,
      image: primaryImage,
      available: activeVariant.stock > 0
    });

    toast({
      title: "Added to bag",
      description: `${product.name} · ${activeVariant.color} · ${activeVariant.size}`,
      tone: "success"
    });
    onOpenChange(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={product.name}
      description={product.category}
      side="auto"
      footer={
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={!canAdd}
          onClick={handleAddToBag}
        >
          <ShoppingBag size={18} aria-hidden="true" />
          <span>{canAdd ? "Add to bag" : "Sold out"}</span>
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-muted">
            <Image
              src={primaryImage}
              alt={primaryAlt}
              fill
              className="object-cover object-top"
              sizes="80px"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <Price amountMinor={price} compareAtMinor={compareAtPrice} size="md" />
            <div>
              {stock <= 0 ? (
                <Badge variant="danger">Sold out</Badge>
              ) : stock <= 4 ? (
                <Badge variant="warning">Only {stock} left</Badge>
              ) : (
                <Badge variant="success">In stock</Badge>
              )}
            </div>
            <Link
              href={`/products/${product.slug}`}
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-[45px] items-center text-xs font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            >
              View full details
            </Link>
          </div>
        </div>

        {colors.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Color:{" "}
              <span className="font-medium normal-case tracking-normal text-foreground">
                {selectedColor}
              </span>
            </p>
            <div role="group" aria-label="Select color" className="flex flex-wrap gap-2">
              {colors.map((c) => {
                const isSelected = selectedColor.trim().toLowerCase() === c.key;
                return (
                  <Chip
                    key={c.key}
                    selected={isSelected}
                    onClick={() => handleSelectColor(c.label)}
                    className="min-h-[45px]"
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full border border-border-strong/60"
                      style={{ backgroundColor: getSwatchColor(c.label) }}
                    />
                    <span>{c.label}</span>
                  </Chip>
                );
              })}
            </div>
          </div>
        )}

        {sizes.length > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Size:{" "}
              <span className="font-medium normal-case tracking-normal text-foreground">
                {selectedSize}
              </span>
            </p>
            <div role="group" aria-label="Select size" className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const variantForSize = resolveVariantForSelection(
                  product.variants,
                  selectedColor,
                  size
                );
                const inStock = Boolean(variantForSize && variantForSize.stock > 0);
                const isSelected =
                  selectedSize.trim().toLowerCase() === size.trim().toLowerCase();
                return (
                  <Chip
                    key={size}
                    selected={isSelected}
                    disabled={!inStock}
                    onClick={() => setSelectedSize(size)}
                    className={!inStock ? "min-h-[45px] line-through" : "min-h-[45px]"}
                  >
                    {size}
                  </Chip>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
