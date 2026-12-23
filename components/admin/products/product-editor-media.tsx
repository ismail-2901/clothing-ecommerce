"use client";

import type { ChangeEvent, RefObject } from "react";
import Image from "next/image";
import { UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";

export function ProductEditorMedia({
  imagePreview,
  imageUploading,
  fileInputRef,
  onFileChange,
  onClear
}: {
  imagePreview: string | null;
  imageUploading: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-5 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-foreground">Product Photography</h2>
        <p className="text-xs text-muted-foreground">
          Portrait 4:5 imagery looks sharpest on collection grids and PDP galleries. Uploaded via Cloudinary on save.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={onFileChange}
        className="sr-only"
        id="product-image-upload"
      />

      {imagePreview ? (
        <div className="flex flex-col items-start gap-5 sm:flex-row">
          <div className="relative aspect-[4/5] w-48 overflow-hidden rounded-[var(--radius-md)] border border-border bg-muted">
            <Image
              src={imagePreview}
              alt="Product preview"
              fill
              className="object-cover"
              sizes="192px"
              unoptimized={imagePreview.startsWith("blob:")}
            />
            <IconButton
              label="Remove image"
              variant="glass"
              onClick={onClear}
              className="absolute top-2 right-2"
            >
              <X size={16} aria-hidden="true" />
            </IconButton>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Primary image ready</p>
            <p className="text-xs text-muted-foreground">
              Replace with a different file or clear to remove it from this listing.
            </p>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={imageUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadCloud size={16} aria-hidden="true" />
              <span>Replace Image</span>
            </Button>
          </div>
        </div>
      ) : (
        <label
          htmlFor="product-image-upload"
          className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-muted/40 p-8 text-center transition-colors hover:bg-muted/70"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-foreground border border-border">
            <UploadCloud size={20} aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">Upload garment photo</p>
            <p className="text-xs text-muted-foreground">JPEG, PNG, WebP, or AVIF · Max 8 MB</p>
          </div>
        </label>
      )}
    </div>
  );
}
