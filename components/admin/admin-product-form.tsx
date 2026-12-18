"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Save } from "lucide-react";
import { ProductEditorBasics } from "@/components/admin/products/product-editor-basics";
import { ProductEditorMedia } from "@/components/admin/products/product-editor-media";
import { ProductEditorSeo } from "@/components/admin/products/product-editor-seo";
import type {
  CategoryOption,
  ProductFormInitialData,
  VariantGroup
} from "@/components/admin/products/product-editor-types";
import { ProductEditorVariants } from "@/components/admin/products/product-editor-variants";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";

export type { CategoryOption, ProductFormInitialData, VariantGroup };

function normalizeSizeList(sizes: string[]): string[] {
  return [
    ...new Set(
      sizes
        .flatMap((s) => (s ? s.split(",") : []))
        .map((s) => s.trim())
        .filter(Boolean)
    )
  ];
}

export function AdminProductForm({
  categories,
  initialData
}: {
  categories: CategoryOption[];
  initialData?: ProductFormInitialData;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [isSlugManual, setIsSlugManual] = useState(isEdit);
  const [description, setDescription] = useState(initialData?.description ?? "");

  const topLevelCategories = categories.filter((c) => !c.parentId);
  const initialCat = categories.find((c) => c.id === initialData?.categoryId);
  const initialParentId =
    initialCat?.parentId ||
    initialCat?.id ||
    topLevelCategories[0]?.id ||
    categories[0]?.id ||
    "";
  const initialSubId = initialCat?.parentId ? initialCat.id : "";

  const [parentCategoryId, setParentCategoryId] = useState(initialParentId);
  const [subcategoryId, setSubcategoryId] = useState(initialSubId);
  const [basePrice, setBasePrice] = useState<number | "">(
    initialData ? Math.round(initialData.basePrice / 100) : ""
  );
  const [material, setMaterial] = useState(initialData?.material ?? "");
  const [careInstructions, setCareInstructions] = useState(
    initialData?.careInstructions ?? ""
  );
  const [status, setStatus] = useState<"PUBLISHED" | "DRAFT">(
    initialData?.status ?? "PUBLISHED"
  );

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(
    initialData?.imageUrl ?? null
  );
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(
    initialData?.imageUrl ?? null
  );
  const [imageUploading, setImageUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const [groups, setGroups] = useState<VariantGroup[]>(
    initialData?.variantGroups?.map((g) => ({
      ...g,
      sizes: normalizeSizeList(g.sizes),
      priceOverride: g.priceOverride ? Math.round(g.priceOverride / 100) : undefined
    })) ?? [{ id: "1", color: "Black", sizes: ["M", "L"], sku: "", stockQuantity: 10 }]
  );

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty && !loading) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, loading]);

  const availableSubcategories = categories.filter(
    (c) => c.parentId === parentCategoryId
  );

  function handleNameChange(val: string) {
    setName(val);
    setIsDirty(true);
    if (!isSlugManual) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
      );
    }
  }

  function handleSlugChange(val: string) {
    setIsSlugManual(true);
    setIsDirty(true);
    setSlug(val.toLowerCase().replace(/[^a-z0-9-]+/g, ""));
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsDirty(true);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setExistingImageUrl(null);
  }

  function clearImage() {
    setIsDirty(true);
    setImageFile(null);
    setImagePreview(null);
    setExistingImageUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function updateGroup(id: string, field: keyof VariantGroup, value: unknown) {
    setIsDirty(true);
    setGroups((prev) =>
      prev.map((g) => (g.id === id ? { ...g, [field]: value } : g))
    );
  }

  const totalVariants = groups.reduce((sum, g) => sum + normalizeSizeList(g.sizes).length, 0);
  const totalStockUnits = groups.reduce(
    (sum, g) => sum + (Number(g.stockQuantity) || 0) * normalizeSizeList(g.sizes).length,
    0
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const effectiveCategoryId = subcategoryId || parentCategoryId;
    if (!name.trim()) return setError("Please enter a product name.");
    if (!slug.trim()) return setError("Please specify a URL slug.");
    if (!effectiveCategoryId) return setError("Please select a primary category.");
    if (!basePrice || Number(basePrice) <= 0) {
      return setError("Please specify a valid base price in BDT.");
    }
    if (groups.length === 0 || groups.some((g) => normalizeSizeList(g.sizes).length === 0)) {
      return setError("Each color group must have at least one size selected.");
    }

    setLoading(true);
    let uploadedUrl = existingImageUrl ?? "";

    if (imageFile) {
      setImageUploading(true);
      try {
        const fd = new FormData();
        fd.append("file", imageFile);
        const upRes = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const upData = (await upRes.json().catch(() => null)) as
          | { url?: string; error?: string }
          | null;
        if (!upRes.ok || !upData?.url) {
          setError(upData?.error ?? "Image upload failed.");
          return;
        }
        uploadedUrl = upData.url;
      } catch {
        setError("Network error while uploading image.");
        return;
      } finally {
        setImageUploading(false);
        setLoading(false);
      }
      setLoading(true);
    }

    try {
      const cleanSlug = slug.trim();
      const mappedVariants = groups.flatMap((g, gi) => {
        const cleanColor = g.color.trim() || "Default";
        const cleanSizes = normalizeSizeList(g.sizes);
        return cleanSizes.map((size, si) => ({
          sku: g.sku.trim()
            ? `${g.sku.trim()}-${size}`
            : `${cleanSlug.slice(0, 4).toUpperCase()}-${cleanColor.slice(0, 3).toUpperCase()}-${size}-${gi + 1}${si + 1}`,
          color: cleanColor,
          size,
          stockQuantity: Number(g.stockQuantity) || 0,
          isAvailable: Number(g.stockQuantity) > 0,
          ...(g.priceOverride && Number(g.priceOverride) > 0
            ? { priceOverride: Math.round(Number(g.priceOverride) * 100) }
            : {})
        }));
      });

      const payload = {
        name: name.trim(),
        slug: cleanSlug,
        description: description.trim(),
        categoryId: effectiveCategoryId,
        basePrice: Math.round(Number(basePrice) * 100),
        material: material.trim() || undefined,
        careInstructions: careInstructions.trim() || undefined,
        status,
        tags: [name.toLowerCase(), status.toLowerCase()],
        images: uploadedUrl ? [uploadedUrl] : [],
        variants: mappedVariants
      };

      const res = await fetch(
        isEdit ? `/api/admin/products/${initialData!.id}` : "/api/admin/products",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }
      );
      const data = (await res.json().catch(() => null)) as { error?: string } | null;

      if (!res.ok) {
        const msg = data?.error ?? "Unable to save product.";
        setError(msg);
        toast({ title: "Save failed", description: msg, tone: "danger" });
        return;
      }

      setIsDirty(false);
      toast({
        title: isEdit ? "Product updated" : "Product created",
        description: name.trim(),
        tone: "success"
      });
      router.push("/admin/products");
      router.refresh();
    } catch {
      const msg = "Network error while saving product.";
      setError(msg);
      toast({ title: "Network error", description: msg, tone: "danger" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-24">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[var(--radius-md)] border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle size={17} aria-hidden="true" className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Tabs
        defaultId="basics"
        tabs={[
          {
            id: "basics",
            label: "Basics",
            content: (
              <ProductEditorBasics
                name={name}
                onNameChange={handleNameChange}
                description={description}
                onDescriptionChange={(v) => {
                  setDescription(v);
                  setIsDirty(true);
                }}
                parentCategoryId={parentCategoryId}
                onParentCategoryChange={(v) => {
                  setParentCategoryId(v);
                  setSubcategoryId("");
                  setIsDirty(true);
                }}
                subcategoryId={subcategoryId}
                onSubcategoryChange={(v) => {
                  setSubcategoryId(v);
                  setIsDirty(true);
                }}
                topLevelCategories={topLevelCategories}
                availableSubcategories={availableSubcategories}
                basePrice={basePrice}
                onBasePriceChange={(v) => {
                  setBasePrice(v);
                  setIsDirty(true);
                }}
                material={material}
                onMaterialChange={(v) => {
                  setMaterial(v);
                  setIsDirty(true);
                }}
                careInstructions={careInstructions}
                onCareInstructionsChange={(v) => {
                  setCareInstructions(v);
                  setIsDirty(true);
                }}
                status={status}
                onStatusChange={(v) => {
                  setStatus(v);
                  setIsDirty(true);
                }}
              />
            )
          },
          {
            id: "media",
            label: "Media",
            content: (
              <ProductEditorMedia
                imagePreview={imagePreview}
                imageUploading={imageUploading}
                fileInputRef={fileInputRef}
                onFileChange={handleFileChange}
                onClear={clearImage}
              />
            )
          },
          {
            id: "variants",
            label: `Variants & Stock (${totalVariants})`,
            content: (
              <ProductEditorVariants
                groups={groups}
                totalVariants={totalVariants}
                totalStockUnits={totalStockUnits}
                onAddGroup={() => {
                  setIsDirty(true);
                  setGroups((prev) => [
                    ...prev,
                    { id: String(Date.now()), color: "", sizes: [], sku: "", stockQuantity: 10 }
                  ]);
                }}
                onRemoveGroup={(id) => {
                  if (groups.length <= 1) return;
                  setIsDirty(true);
                  setGroups((prev) => prev.filter((g) => g.id !== id));
                }}
                onUpdateGroup={updateGroup}
              />
            )
          },
          {
            id: "seo",
            label: "SEO",
            content: (
              <ProductEditorSeo
                name={name}
                slug={slug}
                description={description}
                onSlugChange={handleSlugChange}
              />
            )
          }
        ]}
      />

      <div className="glass-strong sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] px-5 py-3">
        <p className="tabular text-xs text-muted-foreground">
          {isDirty ? "Unsaved changes" : "All changes synced"} · {totalVariants} variants ·{" "}
          {totalStockUnits} units
        </p>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="md">
            <Link href="/admin/products">Cancel</Link>
          </Button>
          <Button type="submit" variant="primary" size="md" loading={loading}>
            <Save size={15} aria-hidden="true" />
            <span>
              {imageUploading
                ? "Uploading…"
                : isEdit
                  ? "Save Changes"
                  : "Create Product"}
            </span>
          </Button>
        </div>
      </div>
    </form>
  );
}
