"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ProductStatus } from "@prisma/client";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileEdit,
  Globe,
  PackageSearch,
  Plus
} from "lucide-react";
import { AdminCategoryFilter } from "@/components/admin/admin-category-filter";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminSearchInput } from "@/components/admin/admin-search-input";
import {
  ProductsBulkBar,
  ProductsBulkDialogs,
  type BulkProductConfirmState,
  type BulkProductExecutionState
} from "@/components/admin/products/products-bulk-bar";
import {
  ProductsDesktopTable,
  ProductsMobileCards
} from "@/components/admin/products/products-table";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  image: string;
  category: string;
  categoryId?: string;
  parentCategory: string | null;
  variantsCount: number;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  status: ProductStatus;
};

export type CategoryHierarchyOption = {
  id: string;
  name: string;
  parentId?: string | null;
  children?: Array<{ id: string; name: string }>;
};

export function AdminProductsManager({
  products,
  totalCount,
  publishedCount,
  draftCount,
  lowStockCount,
  allCategories,
  currentStatus,
  searchQuery,
  currentCategory,
  page = 1,
  totalPages = 1
}: {
  products: AdminProductRow[];
  totalCount: number;
  publishedCount: number;
  draftCount: number;
  lowStockCount: number;
  allCategories: CategoryHierarchyOption[];
  currentStatus?: string;
  searchQuery?: string;
  currentCategory?: string;
  page?: number;
  totalPages?: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [, startTransition] = useTransition();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDialog, setConfirmDialog] = useState<BulkProductConfirmState | null>(null);
  const [bulkResult, setBulkResult] = useState<BulkProductExecutionState | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [bulkNote, setBulkNote] = useState("");

  const pageProductIds = useMemo(() => products.map((p) => p.id), [products]);
  const isAllPageSelected =
    pageProductIds.length > 0 && pageProductIds.every((id) => selectedIds.has(id));

  function toggleSelectAllPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (isAllPageSelected) pageProductIds.forEach((id) => next.delete(id));
      else pageProductIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function initiateBulk(targetStatus: ProductStatus, label: string) {
    const selected = products.filter((p) => selectedIds.has(p.id));
    const eligible: AdminProductRow[] = [];
    const ineligible: Array<{ product: AdminProductRow; reason: string }> = [];

    for (const product of selected) {
      if (product.status === targetStatus) {
        ineligible.push({ product, reason: `Already ${targetStatus.toLowerCase()}` });
      } else {
        eligible.push(product);
      }
    }

    setBulkNote("");
    setConfirmDialog({ targetStatus, label, eligible, ineligible });
  }

  async function executeBulk() {
    if (!confirmDialog || confirmDialog.eligible.length === 0) return;
    setIsExecuting(true);
    try {
      const res = await fetch("/api/admin/products/bulk-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: confirmDialog.eligible.map((p) => p.id),
          newStatus: confirmDialog.targetStatus,
          note: bulkNote.trim() || undefined
        })
      });
      const data = (await res.json().catch(() => null)) as
        | (BulkProductExecutionState & { error?: string })
        | null;
      if (!res.ok || !data) {
        toast({
          title: "Bulk update failed",
          description: data?.error || "Unable to update product status.",
          tone: "danger"
        });
        return;
      }

      setConfirmDialog(null);
      setBulkResult(data);
      setSelectedIds(new Set());
      toast({
        title: "Products updated",
        description: `${data.succeeded} succeeded · ${data.failed} failed`,
        tone: data.failed > 0 ? "danger" : "success"
      });
      startTransition(() => router.refresh());
    } catch {
      toast({ title: "Network error", description: "Unable to complete bulk update.", tone: "danger" });
    } finally {
      setIsExecuting(false);
    }
  }

  function buildHref(overrides: { status?: string; page?: number }) {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (currentCategory) params.set("category", currentCategory);
    const nextStatus = overrides.status !== undefined ? overrides.status : currentStatus;
    if (nextStatus) params.set("status", nextStatus);
    if (overrides.page && overrides.page > 1) params.set("page", String(overrides.page));
    const qs = params.toString();
    return `/admin/products${qs ? `?${qs}` : ""}`;
  }

  const tabs = [
    { label: "All", value: "", count: totalCount },
    { label: "Published", value: "PUBLISHED", count: publishedCount },
    { label: "Draft", value: "DRAFT", count: draftCount },
    { label: "Archived", value: "ARCHIVED" }
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Commerce"
        title="Products"
        description="Manage garments, variants, pricing, and storefront publication state."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Products" }]}
        actions={
          <>
            <Button asChild variant="outline" size="md">
              <a href="/api/admin/export/products" download>
                <Download size={15} aria-hidden="true" />
                <span>Export CSV</span>
              </a>
            </Button>
            <Button asChild variant="primary" size="md">
              <Link href="/admin/products/new">
                <Plus size={16} aria-hidden="true" />
                <span>Add Product</span>
              </Link>
            </Button>
          </>
        }
      />

      <section aria-label="Catalog metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard label="Total Products" value={totalCount} icon={<PackageSearch size={17} />} />
        <AdminKpiCard label="Published" value={publishedCount} tone="success" icon={<Globe size={17} />} />
        <AdminKpiCard label="Drafts" value={draftCount} tone="warning" icon={<FileEdit size={17} />} />
        <AdminKpiCard label="Low Stock (page)" value={lowStockCount} tone={lowStockCount > 0 ? "danger" : "default"} icon={<AlertTriangle size={17} />} />
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <AdminSearchInput placeholder="Search title, slug, SKU, or category…" />
        </div>
        <AdminCategoryFilter categories={allCategories} />
      </div>

      <AdminDataTable
        toolbar={
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const active = (currentStatus?.toUpperCase() || "") === tab.value;
              return (
                <Link
                  key={tab.label}
                  href={buildHref({ status: tab.value, page: 1 })}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className={cn("tabular rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-background/20 text-background" : "bg-muted text-foreground")}>
                      {tab.count}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        }
        bulkBar={
          selectedIds.size > 0 ? (
            <ProductsBulkBar
              selectedCount={selectedIds.size}
              onClear={() => setSelectedIds(new Set())}
              onInitiate={initiateBulk}
            />
          ) : undefined
        }
        isEmpty={products.length === 0}
        empty={
          <EmptyState
            icon={PackageSearch}
            title="No products found"
            description="Adjust your search or filters, or create a new garment."
            action={
              <Button asChild variant="primary" size="md">
                <Link href="/admin/products/new">Add Product</Link>
              </Button>
            }
          />
        }
        desktopTable={
          <ProductsDesktopTable
            products={products}
            selectedIds={selectedIds}
            isAllPageSelected={isAllPageSelected}
            onToggleAll={toggleSelectAllPage}
            onToggleOne={toggleOne}
          />
        }
        mobileCards={
          <ProductsMobileCards
            products={products}
            selectedIds={selectedIds}
            onToggleOne={toggleOne}
          />
        }
        pagination={
          totalPages > 1 ? (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="tabular text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={buildHref({ page: page - 1 })}>
                      <ChevronLeft size={14} aria-hidden="true" />
                      <span>Prev</span>
                    </Link>
                  </Button>
                )}
                {page < totalPages && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={buildHref({ page: page + 1 })}>
                      <span>Next</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          ) : undefined
        }
      />

      <ProductsBulkDialogs
        confirmDialog={confirmDialog}
        bulkNote={bulkNote}
        onChangeNote={setBulkNote}
        isExecuting={isExecuting}
        onCloseConfirm={() => setConfirmDialog(null)}
        onExecute={executeBulk}
        bulkResult={bulkResult}
        onCloseResult={() => setBulkResult(null)}
      />
    </div>
  );
}
