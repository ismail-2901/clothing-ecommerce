"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { PdpBuyBox } from "@/components/product/pdp-buy-box";
import { PdpDetailsTabs, type PdpDetailsTabId } from "@/components/product/pdp-details-tabs";
import { PdpGallery } from "@/components/product/pdp-gallery";
import { PdpMobileBar } from "@/components/product/pdp-mobile-bar";
import { PdpSizeGuideSheet } from "@/components/product/pdp-size-guide-sheet";
import { ProductCard } from "@/components/product/product-card";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { useToast } from "@/components/ui/toast";
import type { CatalogProduct, ProductReviewSummary } from "@/features/catalog/data";
import {
  getAllSizes,
  getCardColors,
  pickDefaultVariant,
  resolveQuickAddVariant,
  selectQuickAddColor
} from "@/lib/ui/product-card";
import { pushRecentlyViewed } from "@/lib/ui/recently-viewed";

export function ProductDetail({
  product,
  reviewSummary,
  relatedProducts = []
}: {
  product: CatalogProduct;
  reviewSummary?: ProductReviewSummary;
  relatedProducts?: CatalogProduct[];
}) {
  const router = useRouter();
  const { addItem, closeDrawer } = useCart();
  const { toast } = useToast();

  const galleryImages = useMemo(
    () =>
      product.images && product.images.length > 0
        ? product.images
        : [{ src: "/elaris-women.jpg", alt: product.name }],
    [product.images, product.name]
  );

  const defaultVariant = useMemo(() => pickDefaultVariant(product.variants), [product.variants]);
  const colors = useMemo(() => getCardColors(product.variants).all, [product.variants]);
  const sizes = useMemo(() => getAllSizes(product.variants), [product.variants]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState(
    () => defaultVariant?.color ?? colors[0]?.label ?? ""
  );
  const [selectedSize, setSelectedSize] = useState(() => defaultVariant?.size ?? sizes[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [tabRequest, setTabRequest] = useState<{ id: PdpDetailsTabId; seq: number }>({
    id: "details",
    seq: 0
  });

  useEffect(() => {
    const fallbackVariant = pickDefaultVariant(product.variants);
    pushRecentlyViewed({
      id: product.id,
      slug: product.slug,
      name: product.name,
      category: product.category,
      price: fallbackVariant?.price ?? 0,
      compareAtPrice: fallbackVariant?.compareAtPrice,
      image: product.images[0]?.src || "/elaris-women.jpg"
    });
  }, [product]);

  const activeVariant = resolveQuickAddVariant(product.variants, selectedColor, selectedSize);
  const priceVariant =
    activeVariant ??
    product.variants.find(
      (v) => v.color.trim().toLowerCase() === selectedColor.trim().toLowerCase()
    ) ??
    defaultVariant ??
    product.variants[0];

  const primaryImage = galleryImages[0]?.src ?? "/elaris-women.jpg";
  const price = priceVariant?.price ?? 0;
  const compareAtPrice = priceVariant?.compareAtPrice;
  const activeStock = activeVariant?.stock ?? 0;
  const canAdd = Boolean(activeVariant && activeStock > 0);
  const safeQuantity = Math.max(1, Math.min(quantity, Math.max(1, activeStock)));

  const handleSelectColor = (nextColor: string) => {
    const next = selectQuickAddColor(product.variants, nextColor, selectedSize);
    setSelectedColor(next.color);
    setSelectedSize(next.size);
    setQuantity(1);
  };

  const handleSelectSize = (nextSize: string) => {
    setSelectedSize(nextSize);
    const nextVariant = resolveQuickAddVariant(product.variants, selectedColor, nextSize);
    setQuantity((prev) => Math.min(prev, Math.max(1, nextVariant?.stock ?? 1)));
  };

  const addCurrentVariantToCart = () => {
    if (!activeVariant || activeVariant.stock <= 0) return false;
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
      quantity: safeQuantity,
      image: galleryImages[activeImageIndex]?.src ?? primaryImage,
      available: activeVariant.stock > 0
    });
    return true;
  };

  const handleAddToBag = () => {
    if (!addCurrentVariantToCart() || !activeVariant) return;
    const parts = [activeVariant.color, activeVariant.size].filter(Boolean);
    toast({
      title: "Added to bag",
      description: [product.name, ...parts].join(" · "),
      tone: "success"
    });
  };

  const handleExpressCheckout = () => {
    if (!addCurrentVariantToCart()) return;
    closeDrawer();
    router.push("/checkout");
  };

  const handleJumpToReviews = () => {
    setTabRequest((prev) => ({ id: "reviews", seq: prev.seq + 1 }));
    document
      .getElementById("pdp-details-tabs")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="container-shell space-y-14 py-6 pb-24 sm:space-y-16 sm:py-8 lg:pb-16">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12 xl:grid-cols-[1.25fr_1fr]">
        <PdpGallery
          productSlug={product.slug}
          productName={product.name}
          images={galleryImages}
          activeIndex={activeImageIndex}
          onSelectIndex={setActiveImageIndex}
        />

        <PdpBuyBox
          product={product}
          reviewSummary={reviewSummary}
          selectedColor={selectedColor}
          selectedSize={selectedSize}
          activeVariant={activeVariant}
          priceVariant={priceVariant}
          quantity={safeQuantity}
          primaryImage={primaryImage}
          onSelectColor={handleSelectColor}
          onSelectSize={handleSelectSize}
          onQuantityChange={setQuantity}
          onOpenSizeGuide={() => setSizeGuideOpen(true)}
          onJumpToReviews={handleJumpToReviews}
          onAddToBag={handleAddToBag}
          onExpressCheckout={handleExpressCheckout}
        />
      </div>

      <PdpDetailsTabs
        product={product}
        reviewSummary={reviewSummary}
        requestedTab={tabRequest.seq > 0 ? tabRequest : undefined}
        onOpenSizeGuide={() => setSizeGuideOpen(true)}
      />

      {relatedProducts.length > 0 && (
        <section
          aria-labelledby="pdp-related-heading"
          className="space-y-6 overflow-x-clip border-t border-border pt-10"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Curated Pairings
              </p>
              <h2
                id="pdp-related-heading"
                className="font-display mt-1 text-[1.75rem] font-normal leading-tight tracking-[-0.02em] text-foreground sm:text-[2rem]"
              >
                Complete the Look
              </h2>
            </div>

            <Link
              href={`/shop?category=${encodeURIComponent(product.categorySlug)}`}
              className="inline-flex min-h-[44px] w-fit items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-accent"
            >
              <span>Explore collection</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0">
            {relatedProducts.map((related) => (
              <div
                key={related.id}
                className="w-[66%] shrink-0 snap-start sm:w-[42%] lg:w-auto"
              >
                <ProductCard product={related} />
              </div>
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed currentSlug={product.slug} />

      <PdpSizeGuideSheet
        open={sizeGuideOpen}
        onOpenChange={setSizeGuideOpen}
        selectedSize={selectedSize}
      />

      <PdpMobileBar
        productName={product.name}
        variantSummary={[selectedColor, selectedSize].filter(Boolean).join(" · ")}
        priceMinor={price}
        compareAtMinor={compareAtPrice}
        canAdd={canAdd}
        onAddToBag={handleAddToBag}
      />
    </div>
  );
}
