"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { CheckoutAccordionCard } from "@/components/checkout/checkout-accordion-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  BD_DIVISIONS,
  getAreasForDistrict,
  getDistrictsForDivision,
  type BdDivision
} from "@/lib/checkout/bd-locations";
import type {
  CheckoutFieldErrors,
  CheckoutFormData
} from "@/lib/checkout/checkout-session";

const CUSTOM_AREA_SENTINEL = "__custom__";

export type CheckoutAddressStepProps = {
  isOpen: boolean;
  isComplete: boolean;
  formData: CheckoutFormData;
  errors: CheckoutFieldErrors;
  onToggle: () => void;
  onChange: <K extends keyof CheckoutFormData>(
    field: K,
    value: CheckoutFormData[K]
  ) => void;
  onDivisionChange: (division: BdDivision) => void;
  onDistrictChange: (district: string) => void;
  onContinue: () => void;
};

export function CheckoutAddressStep({
  isOpen,
  isComplete,
  formData,
  errors,
  onToggle,
  onChange,
  onDivisionChange,
  onDistrictChange,
  onContinue
}: CheckoutAddressStepProps) {
  const [customAreaMode, setCustomAreaMode] = useState(false);

  const districts = getDistrictsForDivision(formData.division);
  const presetAreas = getAreasForDistrict(formData.district);
  const hasPresetAreas = presetAreas.length > 0;
  const isKnownPreset = formData.area !== "" && presetAreas.includes(formData.area);
  const showCustomAreaInput =
    hasPresetAreas && (customAreaMode || (formData.area !== "" && !isKnownPreset));

  const areaSelectValue = showCustomAreaInput
    ? CUSTOM_AREA_SENTINEL
    : isKnownPreset
      ? formData.area
      : "";

  const divisionOptions = BD_DIVISIONS.map((d) => ({ value: d, label: d }));
  const districtOptions = districts.map((d) => ({ value: d, label: d }));
  const areaOptions = [
    { value: "", label: "Select area (optional)" },
    ...presetAreas.map((a) => ({ value: a, label: a })),
    { value: CUSTOM_AREA_SENTINEL, label: "Other area (type manually)" }
  ];

  const summaryText = [
    formData.address.trim(),
    formData.area.trim(),
    formData.district.trim(),
    formData.division
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <CheckoutAccordionCard
      stepNumber={2}
      title="Shipping Address"
      summary={
        summaryText || "Bangladesh division, district, area & street address"
      }
      isOpen={isOpen}
      isComplete={isComplete}
      testId="checkout-step-address"
      onToggle={onToggle}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          id="division"
          name="division"
          label="Division"
          value={formData.division}
          options={divisionOptions}
          error={errors.division}
          onChange={(e) => {
            setCustomAreaMode(false);
            onDivisionChange(e.target.value as BdDivision);
          }}
        />

        <Select
          id="city"
          name="city"
          label="District / City"
          value={formData.district}
          options={districtOptions}
          error={errors.district}
          onChange={(e) => {
            setCustomAreaMode(false);
            onDistrictChange(e.target.value);
          }}
        />

        {hasPresetAreas ? (
          <Select
            id="area-select"
            name="areaSelect"
            label="Area / Neighborhood"
            value={areaSelectValue}
            options={areaOptions}
            onChange={(e) => {
              const val = e.target.value;
              if (val === CUSTOM_AREA_SENTINEL) {
                setCustomAreaMode(true);
                onChange("area", "");
              } else {
                setCustomAreaMode(false);
                onChange("area", val);
              }
            }}
          />
        ) : (
          <Input
            id="area"
            name="area"
            label="Area / Thana (optional)"
            type="text"
            value={formData.area}
            onChange={(e) => onChange("area", e.target.value)}
            placeholder="e.g. Sadar"
          />
        )}

        <Input
          id="postalCode"
          name="postalCode"
          label="Postal code (optional)"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          value={formData.postalCode}
          onChange={(e) => onChange("postalCode", e.target.value)}
          placeholder="e.g. 1213"
        />

        {showCustomAreaInput && (
          <div className="sm:col-span-2">
            <Input
              id="area"
              name="area"
              label="Custom area / thana"
              type="text"
              value={formData.area}
              onChange={(e) => onChange("area", e.target.value)}
              placeholder="Enter your neighborhood or thana"
            />
          </div>
        )}

        <div className="sm:col-span-2">
          <Input
            id="address"
            name="address"
            label="Street address & house / flat"
            type="text"
            autoComplete="street-address"
            required
            value={formData.address}
            onChange={(e) => onChange("address", e.target.value)}
            placeholder="House 42, Road 11, Block C"
            error={errors.address}
          />
        </div>

        <div className="sm:col-span-2">
          <Input
            id="line2"
            name="line2"
            label="Landmark or courier note (optional)"
            type="text"
            value={formData.line2}
            onChange={(e) => onChange("line2", e.target.value)}
            placeholder="Near Banani Bridge, call on arrival"
          />
        </div>
      </div>

      <div className="border-t border-border pt-3">
        <Checkbox
          id="saveInfo"
          name="saveInfo"
          checked={formData.saveInfo}
          onChange={(e) => onChange("saveInfo", e.target.checked)}
          label="Remember details for this browser session"
          description="Kept transiently in session storage only — never written to permanent local storage."
        />
      </div>

      <div className="flex justify-end pt-1">
        <Button type="button" variant="secondary" size="md" onClick={onContinue}>
          <span>Continue to Delivery</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </CheckoutAccordionCard>
  );
}
