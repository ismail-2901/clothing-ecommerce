import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Price } from "@/components/ui/price";
import { WishlistRemoveButton } from "@/components/wishlist/wishlist-remove-button";
import { prisma } from "@/db/prisma";
import { getServerUser } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function AccountWishlistPage() {
  const user = await getServerUser();
  if (!user) {
    redirect("/login?callbackUrl=/account/wishlist");
  }

  const wishlist = await prisma.wishlist.findUnique({
    where: { userId: user.id },
    include: {
      items: {
        orderBy: { createdAt: "desc" },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              basePrice: true,
              salePrice: true,
              images: {
                orderBy: { position: "asc" },
                take: 1,
                select: { url: true, alt: true }
              }
            }
          }
        }
      }
    }
  });

  const items = wishlist?.items ?? [];

  return (
    <div className="container-shell max-w-5xl space-y-8 py-8 sm:py-12">
      <div className="space-y-4 border-b border-border pb-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Account", href: "/account" },
            { label: "Wishlist" }
          ]}
          className="text-xs"
        />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-display text-[2rem] font-normal leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.5rem]">
              Saved Wardrobe
            </h1>
            <p className="tabular text-sm text-muted-foreground">
              {items.length} {items.length === 1 ? "piece" : "pieces"} saved for
              later.
            </p>
          </div>
          <Link
            href="/account"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to account</span>
          </Link>
        </div>
      </div>

      <h2 className="sr-only">Wishlist items</h2>

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Browse our collections and tap the heart icon on any garment to keep it saved here."
          action={
            <Button asChild variant="primary" size="md">
              <Link href="/shop">
                <span>Explore collection</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const p = item.product;
            const price = p.salePrice ?? p.basePrice;
            const hasDiscount = Boolean(p.salePrice && p.salePrice < p.basePrice);
            const discountPct = hasDiscount
              ? Math.round(((p.basePrice - p.salePrice!) / p.basePrice) * 100)
              : null;
            const imageUrl = p.images[0]?.url ?? "/elaris-women.jpg";
            const imageAlt = p.images[0]?.alt ?? p.name;

            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface shadow-sm"
              >
                <div>
                  <div className="relative aspect-[3/4] overflow-hidden border-b border-border bg-muted">
                    <Link
                      href={`/products/${p.slug}`}
                      className="block h-full w-full"
                    >
                      <Image
                        src={imageUrl}
                        alt={imageAlt}
                        fill
                        className="object-cover transition-transform duration-[var(--dur-slow)] ease-[var(--ease-spring)] group-hover:scale-[1.03]"
                        sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 94vw"
                        unoptimized={imageUrl.startsWith("/")}
                      />
                    </Link>
                    {hasDiscount && discountPct && (
                      <Badge
                        variant="accent"
                        className="tabular absolute left-3 top-3"
                      >
                        {discountPct}% OFF
                      </Badge>
                    )}
                    <WishlistRemoveButton productId={p.id} />
                  </div>

                  <div className="space-y-1.5 p-4">
                    <h3 className="truncate text-sm font-semibold text-foreground">
                      <Link
                        href={`/products/${p.slug}`}
                        className="hover:underline"
                      >
                        {p.name}
                      </Link>
                    </h3>
                    <Price
                      amountMinor={price}
                      compareAtMinor={hasDiscount ? p.basePrice : null}
                      size="sm"
                    />
                  </div>
                </div>

                <div className="border-t border-border p-4">
                  <Button
                    asChild
                    variant="secondary"
                    size="md"
                    className="w-full"
                  >
                    <Link href={`/products/${p.slug}`}>Select options</Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
