"use client";

import type { FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

export type CategoryFormValues = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  parentId: string;
};

export function CategoryFormSheet({
  open,
  mode,
  values,
  parentOptions,
  saving,
  error,
  onOpenChange,
  onChange,
  onSubmit
}: {
  open: boolean;
  mode: "create" | "edit";
  values: CategoryFormValues;
  parentOptions: Array<{ id: string; name: string }>;
  saving: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onChange: (patch: Partial<CategoryFormValues>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  const formId = "category-sheet-form";

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
      side="auto"
      title={mode === "create" ? "New Category" : "Edit Category"}
      description="Organize storefront collections and mega-menu hierarchy."
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form={formId} variant="primary" size="md" loading={saving}>
            {mode === "create" ? "Create Category" : "Save Changes"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-danger/25 bg-danger/10 px-3 py-2.5 text-xs text-danger"
          >
            <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Input
          id="category-name"
          label="Category Name"
          required
          placeholder="e.g. Linen Shirts"
          value={values.name}
          onChange={(e) => {
            const nextName = e.target.value;
            if (mode === "create") {
              onChange({
                name: nextName,
                slug: nextName
                  .toLowerCase()
                  .trim()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-+|-+$/g, "")
              });
            } else {
              onChange({ name: nextName });
            }
          }}
        />

        <Input
          id="category-slug"
          label="URL Slug"
          required
          placeholder="linen-shirts"
          value={values.slug}
          onChange={(e) =>
            onChange({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "") })
          }
        />

        <Select
          id="category-parent"
          label="Parent Category"
          value={values.parentId}
          onChange={(e) => onChange({ parentId: e.target.value })}
          options={[
            { value: "", label: "Top-level collection" },
            ...parentOptions.map((opt) => ({ value: opt.id, label: opt.name }))
          ]}
        />

        <Input
          id="category-image"
          label="Cover Image URL (Optional)"
          placeholder="https://res.cloudinary.com/..."
          value={values.imageUrl}
          onChange={(e) => onChange({ imageUrl: e.target.value })}
        />

        <Textarea
          id="category-description"
          label="Description (Optional)"
          rows={3}
          placeholder="Brief editorial summary for collection headers."
          value={values.description}
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </form>
    </Sheet>
  );
}

export function DeleteCategoryDialog({
  categoryName,
  productCount,
  deleting,
  onClose,
  onConfirm
}: {
  categoryName: string | null;
  productCount: number;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={categoryName !== null}
      onOpenChange={(next) => {
        if (!next && !deleting) onClose();
      }}
      title="Delete category?"
      description={
        categoryName
          ? `"${categoryName}" currently holds ${productCount} product(s).`
          : undefined
      }
      footer={
        <>
          <Button type="button" variant="outline" size="md" disabled={deleting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="danger" size="md" loading={deleting} onClick={onConfirm}>
            Delete
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted-foreground">
        Categories with active products or subcategories may be blocked from deletion by server rules.
      </p>
    </Dialog>
  );
}
