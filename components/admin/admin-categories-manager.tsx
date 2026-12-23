"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Folder, FolderTree, LayoutGrid, Pencil, Plus, Trash2 } from "lucide-react";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  CategoryFormSheet,
  DeleteCategoryDialog,
  type CategoryFormValues
} from "@/components/admin/categories/category-form-sheet";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId?: string | null;
  parent?: { id: string; name: string } | null;
  _count: { products: number };
};

const EMPTY_FORM: CategoryFormValues = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  parentId: ""
};

export function AdminCategoriesManager({
  initialCategories
}: {
  initialCategories: CategoryItem[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [sheetMode, setSheetMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<CategoryFormValues>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CategoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const topLevel = useMemo(
    () => initialCategories.filter((c) => !c.parentId),
    [initialCategories]
  );
  const childrenByParent = useMemo(() => {
    const map = new Map<string, CategoryItem[]>();
    for (const c of initialCategories) {
      if (c.parentId) {
        const list = map.get(c.parentId) ?? [];
        list.push(c);
        map.set(c.parentId, list);
      }
    }
    return map;
  }, [initialCategories]);

  const totalProducts = initialCategories.reduce((sum, c) => sum + c._count.products, 0);

  const filteredTop = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    if (!needle) return topLevel;
    return topLevel.filter((parent) => {
      if (
        parent.name.toLowerCase().includes(needle) ||
        parent.slug.toLowerCase().includes(needle)
      ) {
        return true;
      }
      const kids = childrenByParent.get(parent.id) ?? [];
      return kids.some(
        (k) =>
          k.name.toLowerCase().includes(needle) || k.slug.toLowerCase().includes(needle)
      );
    });
  }, [topLevel, childrenByParent, searchTerm]);

  function openCreate(parentId = "") {
    setFormValues({ ...EMPTY_FORM, parentId });
    setEditingId(null);
    setFormError(null);
    setSheetMode("create");
  }

  function openEdit(cat: CategoryItem) {
    setFormValues({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? "",
      imageUrl: cat.imageUrl ?? "",
      parentId: cat.parentId ?? ""
    });
    setEditingId(cat.id);
    setFormError(null);
    setSheetMode("edit");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const isEdit = sheetMode === "edit" && editingId;
      const res = await fetch(
        isEdit ? `/api/admin/categories/${editingId}` : "/api/admin/categories",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formValues.name.trim(),
            slug: formValues.slug.trim(),
            description: formValues.description.trim() || (isEdit ? null : undefined),
            imageUrl: formValues.imageUrl.trim() || (isEdit ? null : undefined),
            parentId: formValues.parentId || (isEdit ? null : undefined)
          })
        }
      );
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        return setFormError(data?.error ?? "Unable to save category.");
      }

      setSheetMode(null);
      toast({
        title: isEdit ? "Category updated" : "Category created",
        description: formValues.name.trim(),
        tone: "success"
      });
      router.refresh();
    } catch {
      setFormError("Network error while saving category.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        return toast({
          title: "Delete failed",
          description: data?.error ?? "Unable to delete category.",
          tone: "danger"
        });
      }
      toast({ title: "Category deleted", description: deleting.name, tone: "success" });
      setDeleting(null);
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Unable to delete category.", tone: "danger" });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Commerce"
        title="Categories"
        description="Manage top-level collections, nested subcategories, and mega-menu navigation structure."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Categories" }]}
        actions={
          <Button type="button" variant="primary" size="md" onClick={() => openCreate()}>
            <Plus size={16} aria-hidden="true" />
            <span>New Category</span>
          </Button>
        }
      />

      <section aria-label="Category metrics" className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <AdminKpiCard label="Total Categories" value={initialCategories.length} icon={<LayoutGrid size={17} />} />
        <AdminKpiCard label="Top-Level Groups" value={topLevel.length} icon={<FolderTree size={17} />} />
        <AdminKpiCard label="Assigned Products" value={totalProducts} icon={<Folder size={17} />} />
      </section>

      <div className="max-w-md">
        <Input
          id="category-search"
          aria-label="Filter categories"
          placeholder="Search category name or slug…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {filteredTop.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories found"
          description="Adjust your search or create a new top-level collection."
          action={
            <Button type="button" variant="primary" size="md" onClick={() => openCreate()}>
              New Category
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredTop.map((parent) => {
            const kids = childrenByParent.get(parent.id) ?? [];
            return (
              <section
                key={parent.id}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">{parent.name}</h2>
                      <span className="tabular rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                        {parent._count.products} products
                      </span>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">/{parent.slug}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <Button type="button" variant="outline" size="sm" onClick={() => openCreate(parent.id)}>
                      <Plus size={13} aria-hidden="true" />
                      <span>Subcategory</span>
                    </Button>
                    <Link
                      href={`/shop?category=${parent.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${parent.name} in storefront`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <ExternalLink size={15} aria-hidden="true" />
                    </Link>
                    <IconButton label={`Edit ${parent.name}`} variant="ghost" onClick={() => openEdit(parent)}>
                      <Pencil size={15} aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Delete ${parent.name}`}
                      variant="ghost"
                      onClick={() => setDeleting(parent)}
                      className="text-danger hover:bg-danger/10"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>

                {kids.length > 0 && (
                  <ul className="divide-y divide-border border-t border-border bg-muted/25">
                    {kids.map((child) => (
                      <li key={child.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 pl-8">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">{child.name}</p>
                          <p className="tabular font-mono text-xs text-muted-foreground">
                            /{child.slug} · {child._count.products} products
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <IconButton label={`Edit ${child.name}`} variant="ghost" onClick={() => openEdit(child)}>
                            <Pencil size={15} aria-hidden="true" />
                          </IconButton>
                          <IconButton
                            label={`Delete ${child.name}`}
                            variant="ghost"
                            onClick={() => setDeleting(child)}
                            className="text-danger hover:bg-danger/10"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </IconButton>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <CategoryFormSheet
        open={sheetMode !== null}
        mode={sheetMode ?? "create"}
        values={formValues}
        parentOptions={topLevel.filter((c) => c.id !== editingId)}
        saving={saving}
        error={formError}
        onOpenChange={(open) => {
          if (!open) setSheetMode(null);
        }}
        onChange={(patch) => setFormValues((prev) => ({ ...prev, ...patch }))}
        onSubmit={handleSubmit}
      />

      <DeleteCategoryDialog
        categoryName={deleting?.name ?? null}
        productCount={deleting?._count.products ?? 0}
        deleting={isDeleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
