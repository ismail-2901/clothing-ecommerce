"use client";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { CategoryOption } from "@/components/admin/products/product-editor-types";

export function ProductEditorBasics({
  name,
  onNameChange,
  description,
  onDescriptionChange,
  parentCategoryId,
  onParentCategoryChange,
  subcategoryId,
  onSubcategoryChange,
  topLevelCategories,
  availableSubcategories,
  basePrice,
  onBasePriceChange,
  material,
  onMaterialChange,
  careInstructions,
  onCareInstructionsChange,
  status,
  onStatusChange
}: {
  name: string;
  onNameChange: (val: string) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  parentCategoryId: string;
  onParentCategoryChange: (val: string) => void;
  subcategoryId: string;
  onSubcategoryChange: (val: string) => void;
  topLevelCategories: CategoryOption[];
  availableSubcategories: CategoryOption[];
  basePrice: number | "";
  onBasePriceChange: (val: number | "") => void;
  material: string;
  onMaterialChange: (val: string) => void;
  careInstructions: string;
  onCareInstructionsChange: (val: string) => void;
  status: "PUBLISHED" | "DRAFT";
  onStatusChange: (val: "PUBLISHED" | "DRAFT") => void;
}) {
  return (
    <div className="grid gap-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="product-name"
          label="Product Name"
          required
          placeholder="e.g. Handloom Ivory Linen Shirt"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
        />
        <Input
          id="product-base-price"
          type="number"
          min={1}
          step="1"
          label="Base Price (BDT)"
          required
          placeholder="2850"
          value={basePrice}
          onChange={(e) =>
            onBasePriceChange(e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))
          }
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Select
          id="product-parent-category"
          label="Primary Category"
          required
          value={parentCategoryId}
          onChange={(e) => onParentCategoryChange(e.target.value)}
          options={topLevelCategories.map((cat) => ({
            value: cat.id,
            label: cat.name
          }))}
        />

        <Select
          id="product-subcategory"
          label="Subcategory (Optional)"
          value={subcategoryId}
          disabled={availableSubcategories.length === 0}
          onChange={(e) => onSubcategoryChange(e.target.value)}
          options={[
            { value: "", label: "None (use primary)" },
            ...availableSubcategories.map((sub) => ({
              value: sub.id,
              label: sub.name
            }))
          ]}
        />

        <Select
          id="product-status"
          label="Publication Status"
          value={status}
          onChange={(e) =>
            onStatusChange(e.target.value === "DRAFT" ? "DRAFT" : "PUBLISHED")
          }
          options={[
            { value: "PUBLISHED", label: "Published (Live)" },
            { value: "DRAFT", label: "Draft (Hidden)" }
          ]}
        />
      </div>

      <Textarea
        id="product-description"
        label="Description"
        rows={4}
        placeholder="Describe fabric drape, fit, construction details, and styling notes."
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="product-material"
          label="Material Composition"
          placeholder="e.g. 100% Organic Linen, 180 GSM"
          value={material}
          onChange={(e) => onMaterialChange(e.target.value)}
        />
        <Input
          id="product-care"
          label="Care Instructions"
          placeholder="e.g. Cold gentle wash, line dry in shade"
          value={careInstructions}
          onChange={(e) => onCareInstructionsChange(e.target.value)}
        />
      </div>
    </div>
  );
}
