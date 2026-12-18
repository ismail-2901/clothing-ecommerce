"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";

type SizeRow = {
  size: string;
  chestIn: string;
  chestCm: string;
  waistIn: string;
  waistCm: string;
  hipIn: string;
  hipCm: string;
  lenIn: string;
  lenCm: string;
};

const SIZE_CHART: SizeRow[] = [
  { size: "XS", chestIn: "34–36", chestCm: "86–91", waistIn: "28–30", waistCm: "71–76", hipIn: "34–36", hipCm: "86–91", lenIn: "27", lenCm: "68" },
  { size: "S", chestIn: "36–38", chestCm: "91–96", waistIn: "30–32", waistCm: "76–81", hipIn: "36–38", hipCm: "91–96", lenIn: "28", lenCm: "71" },
  { size: "M", chestIn: "38–40", chestCm: "96–101", waistIn: "32–34", waistCm: "81–86", hipIn: "38–40", hipCm: "96–101", lenIn: "29", lenCm: "74" },
  { size: "L", chestIn: "40–42", chestCm: "101–106", waistIn: "34–36", waistCm: "86–91", hipIn: "40–42", hipCm: "101–106", lenIn: "30", lenCm: "76" },
  { size: "XL", chestIn: "42–44", chestCm: "106–111", waistIn: "36–38", waistCm: "91–96", hipIn: "42–44", hipCm: "106–111", lenIn: "31", lenCm: "79" },
  { size: "XXL", chestIn: "44–46", chestCm: "111–116", waistIn: "38–40", waistCm: "96–101", hipIn: "44–46", hipCm: "111–116", lenIn: "32", lenCm: "81" }
];

export type PdpSizeGuideSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedSize?: string;
};

export function PdpSizeGuideSheet({
  open,
  onOpenChange,
  selectedSize
}: PdpSizeGuideSheetProps) {
  const [unit, setUnit] = useState<"in" | "cm">("in");
  const normalizedSelected = selectedSize?.trim().toUpperCase() ?? "";

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Size & Fit Guide"
      description="Measurements refer to garment dimensions across our tailored silhouettes."
      side="auto"
      className="md:w-[min(100vw,34rem)]"
      footer={
        <Button
          variant="outline"
          size="md"
          onClick={() => onOpenChange(false)}
          className="w-full sm:w-auto"
        >
          Done
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {unit === "in" ? "Displayed in inches" : "Displayed in centimeters"}
          </p>
          <Segmented
            value={unit}
            onChange={setUnit}
            label="Measurement unit"
            options={[
              { value: "in", label: "Inches" },
              { value: "cm", label: "CM" }
            ]}
          />
        </div>

        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-border bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2.5">
                  Size
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Chest
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Waist
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Hip
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Length
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-foreground">
              {SIZE_CHART.map((row) => {
                const isSelected = normalizedSelected === row.size;
                return (
                  <tr
                    key={row.size}
                    className={cn(
                      "transition-colors",
                      isSelected ? "bg-muted font-semibold" : "hover:bg-muted/50"
                    )}
                  >
                    <th scope="row" className="px-3 py-2.5 font-semibold">
                      {row.size}
                    </th>
                    <td className="tabular px-3 py-2.5">
                      {unit === "in" ? row.chestIn : row.chestCm}
                    </td>
                    <td className="tabular px-3 py-2.5">
                      {unit === "in" ? row.waistIn : row.waistCm}
                    </td>
                    <td className="tabular px-3 py-2.5">
                      {unit === "in" ? row.hipIn : row.hipCm}
                    </td>
                    <td className="tabular px-3 py-2.5">
                      {unit === "in" ? row.lenIn : row.lenCm}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-1.5 rounded-[var(--radius-md)] border border-border bg-surface p-4 text-xs leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">How to measure</p>
          <p>
            <strong className="font-medium text-foreground">Chest:</strong> Measure around the
            fullest part of your chest, keeping the tape horizontal.
          </p>
          <p>
            <strong className="font-medium text-foreground">Waist:</strong> Measure around the
            narrowest part of your natural waistline.
          </p>
          <p>
            <strong className="font-medium text-foreground">Hips:</strong> Measure around the
            fullest part of your hips with feet together.
          </p>
          <p className="pt-1">
            Between sizes? Choose your standard size for a relaxed editorial drape, or size down
            for a sharper tailored contour.
          </p>
        </div>
      </div>
    </Sheet>
  );
}
