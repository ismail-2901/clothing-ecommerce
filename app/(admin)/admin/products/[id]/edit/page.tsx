export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  AdminProductForm,
  type ProductFormInitialData
} from "@/components/admin/admin-product-form";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { Button } from "@/components/ui/button";
import { prisma } from "@/db/prisma";

type Props = { params: Promise<{ id: string }> };

export default async function AdminProductEditPage({ params }: Props) {
  const { id } = await params;

  const [categories, product] = await Promise.all([
    prisma.category.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        slug: true,
        parentId: true,
        parent: { select: { id: true, name: true } },
        children: {
          where: { deletedAt: null },
          select: { id: true, name: true, slug: true },
          orderBy: [{ position: "asc" }, { name: "asc" }]
        }
      },
      orderBy: [{ position: "asc" }, { name: "asc" }]
    }),
    prisma.product.findUnique({
      where: { id, deletedAt: null },
      include: {
        variants: { where: { deletedAt: null }, orderBy: [{ color: "asc" }, { size: "asc" }] },
        images: { orderBy: { position: "asc" }, take: 1 }
      }
    })
  ]);

  if (!product) notFound();

  const groupMap = new Map<
    string,
    { sizes: string[]; stockQuantity: number; priceOverride?: number }
  >();
  for (const v of product.variants) {
    if (!groupMap.has(v.color)) {
      groupMap.set(v.color, {
        sizes: [],
        stockQuantity: v.stockQuantity,
        priceOverride: v.priceOverride ?? undefined
      });
    }
    const sizeParts = v.size.includes(",")
      ? v.size
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [v.size];
    for (const s of sizeParts) {
      if (!groupMap.get(v.color)!.sizes.includes(s)) {
        groupMap.get(v.color)!.sizes.push(s);
      }
    }
  }

  const variantGroups: ProductFormInitialData["variantGroups"] = Array.from(
    groupMap.entries()
  ).map(([color, { sizes, stockQuantity, priceOverride }], i) => ({
    id: String(i + 1),
    color,
    sizes,
    sku: "",
    stockQuantity,
    priceOverride
  }));

  const initialData: ProductFormInitialData = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    categoryId: product.categoryId,
    basePrice: product.basePrice,
    material: product.material,
    careInstructions: product.careInstructions,
    status: product.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
    imageUrl: product.images[0]?.url ?? null,
    variantGroups
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={product.status}
        title={product.name}
        description="Update specifications, photography, variants, and search metadata."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Products", href: "/admin/products" },
          { label: "Edit" }
        ]}
        actions={
          <>
            <Button asChild variant="outline" size="md">
              <Link href={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={15} aria-hidden="true" />
                <span>View Live</span>
              </Link>
            </Button>
            <DeleteProductButton
              productId={product.id}
              productName={product.name}
              redirectTo="/admin/products"
            />
          </>
        }
      />

      <AdminProductForm categories={categories} initialData={initialData} />
    </div>
  );
}
