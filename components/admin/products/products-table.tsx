"use client";

import Image from "next/image";
import Link from "next/link";
import type { ProductStatus } from "@prisma/client";
import { Eye, Pencil } from "lucide-react";
import type { AdminProductRow } from "@/components/admin/admin-products-manager";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

function ProductStatusPill({ status }: { status: ProductStatus }) {
  const tone =
    status === "PUBLISHED"
      ? "border-success/25 bg-success/12 text-success"
      : status === "DRAFT"
        ? "border-warning/25 bg-warning/12 text-warning"
        : "border-border bg-muted text-muted-foreground";
  return (
    <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", tone)}>
      {status}
    </span>
  );
}

function StockLabel({ total }: { total: number }) {
  return (
    <span
      className={cn(
        "tabular text-xs font-semibold",
        total <= 0 ? "text-danger" : total <= 5 ? "text-warning" : "text-foreground"
      )}
    >
      {total <= 0 ? "Out of stock" : `${total} in stock`}
    </span>
  );
}

function formatPriceRange(minPrice: number, maxPrice: number): string {
  return minPrice === maxPrice
    ? formatMoney(minPrice)
    : `${formatMoney(minPrice)} – ${formatMoney(maxPrice)}`;
}

export function ProductsDesktopTable({
  products,
  selectedIds,
  isAllPageSelected,
  onToggleAll,
  onToggleOne
}: {
  products: AdminProductRow[];
  selectedIds: Set<string>;
  isAllPageSelected: boolean;
  onToggleAll: () => void;
  onToggleOne: (id: string) => void;
}) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        <tr>
          <th className="w-12 px-4 py-3">
            <input
              type="checkbox"
              checked={isAllPageSelected}
              onChange={onToggleAll}
              aria-label="Select all products on page"
              className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
            />
          </th>
          <th className="px-4 py-3">Product</th>
          <th className="px-4 py-3">Category</th>
          <th className="px-4 py-3">Price</th>
          <th className="px-4 py-3">Inventory</th>
          <th className="px-4 py-3">Status</th>
          <th className="px-4 py-3 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {products.map((product) => {
          const checked = selectedIds.has(product.id);
          return (
            <tr
              key={product.id}
              className={checked ? "bg-accent/6" : "transition-colors hover:bg-muted/40"}
            >
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleOne(product.id)}
                  aria-label={`Select ${product.name}`}
                  className="h-4 w-4 rounded border-border-strong accent-accent cursor-pointer"
                />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-border bg-muted">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover"
                      sizes="44px"
                    />
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="block max-w-[240px] truncate font-medium text-foreground hover:text-accent hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="tabular text-xs text-muted-foreground">
                      {product.variantsCount} {product.variantsCount === 1 ? "variant" : "variants"}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-xs text-muted-foreground">
                {product.parentCategory ? `${product.parentCategory} / ` : ""}
                <span className="font-medium text-foreground">{product.category}</span>
              </td>
              <td className="tabular px-4 py-3 font-medium text-foreground whitespace-nowrap">
                {formatPriceRange(product.minPrice, product.maxPrice)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <StockLabel total={product.totalStock} />
              </td>
              <td className="px-4 py-3">
                <ProductStatusPill status={product.status} />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <Link
                    href={`/products/${product.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Preview ${product.name}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Eye size={16} aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/admin/products/${product.id}/edit`}
                    aria-label={`Edit ${product.name}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted"
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </Link>
                  <DeleteProductButton productId={product.id} productName={product.name} />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function ProductsMobileCards({
  products,
  selectedIds,
  onToggleOne
}: {
  products: AdminProductRow[];
  selectedIds: Set<string>;
  onToggleOne: (id: string) => void;
}) {
  return (
    <>
      {products.map((product) => {
        const checked = selectedIds.has(product.id);
        return (
          <article key={product.id} className={checked ? "space-y-3 bg-accent/6 p-4" : "space-y-3 p-4"}>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleOne(product.id)}
                aria-label={`Select ${product.name}`}
                className="mt-1 h-4 w-4 shrink-0 rounded border-border-strong accent-accent cursor-pointer"
              />
              <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-border bg-muted">
                <Image src={product.image} alt={product.name} fill className="object-cover" sizes="48px" />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="block truncate text-sm font-semibold text-foreground hover:underline"
                >
                  {product.name}
                </Link>
                <p className="text-xs text-muted-foreground">{product.category}</p>
                <p className="tabular text-xs font-semibold text-foreground">
                  {formatPriceRange(product.minPrice, product.maxPrice)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <ProductStatusPill status={product.status} />
                <StockLabel total={product.totalStock} />
              </div>
              <div className="flex items-center gap-1">
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
                >
                  Edit
                </Link>
                <DeleteProductButton productId={product.id} productName={product.name} />
              </div>
            </div>
          </article>
        );
      })}
    </>
  );
}
