export const dynamic = "force-dynamic";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminProductForm } from "@/components/admin/admin-product-form";
import { prisma } from "@/db/prisma";

export default async function AdminProductNewPage() {
  const categories = await prisma.category.findMany({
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
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalog Creation"
        title="Add New Product"
        description="Define specifications, upload garment photography, and generate color/size variant matrices."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Products", href: "/admin/products" },
          { label: "New" }
        ]}
      />

      <AdminProductForm categories={categories} />
    </div>
  );
}
