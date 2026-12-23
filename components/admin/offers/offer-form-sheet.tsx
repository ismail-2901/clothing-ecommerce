"use client";

import type { FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";

export type CouponFormValues = {
  code: string;
  title: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  value: number | "";
  minSubtotal: number | "";
  usageLimit: number | "";
  endsAt: string;
  status: "ACTIVE" | "INACTIVE";
};

export function OfferFormSheet({
  open,
  mode,
  values,
  saving,
  error,
  onOpenChange,
  onChange,
  onSubmit
}: {
  open: boolean;
  mode: "create" | "edit";
  values: CouponFormValues;
  saving: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onChange: (patch: Partial<CouponFormValues>) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  const formId = "offer-sheet-form";

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
      side="auto"
      title={mode === "create" ? "Create Promotion" : `Edit ${values.code}`}
      description="Configure discount rules validated server-side during checkout."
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
            {mode === "create" ? "Create Code" : "Save Changes"}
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

        {mode === "create" && (
          <>
            <Input
              id="offer-code"
              label="Coupon Code"
              required
              placeholder="e.g. WINTER15"
              value={values.code}
              onChange={(e) => onChange({ code: e.target.value.toUpperCase().replace(/\s+/g, "") })}
            />
            <Select
              id="offer-type"
              label="Discount Type"
              value={values.type}
              onChange={(e) =>
                onChange({ type: e.target.value as CouponFormValues["type"] })
              }
              options={[
                { value: "PERCENTAGE", label: "Percentage (%)" },
                { value: "FIXED_AMOUNT", label: "Fixed Amount (BDT)" },
                { value: "FREE_SHIPPING", label: "Free Delivery" }
              ]}
            />
            {values.type !== "FREE_SHIPPING" && (
              <Input
                id="offer-value"
                type="number"
                min={1}
                label={values.type === "PERCENTAGE" ? "Percent Off (%)" : "Discount Amount (BDT)"}
                required
                value={values.value}
                onChange={(e) =>
                  onChange({ value: e.target.value === "" ? "" : Math.max(0, Number(e.target.value)) })
                }
              />
            )}
          </>
        )}

        <Input
          id="offer-title"
          label="Offer Title"
          required
          placeholder="e.g. Winter Knitwear 15% Off"
          value={values.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />

        {mode === "edit" && (
          <Select
            id="offer-status"
            label="Status"
            value={values.status}
            onChange={(e) =>
              onChange({ status: e.target.value === "INACTIVE" ? "INACTIVE" : "ACTIVE" })
            }
            options={[
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" }
            ]}
          />
        )}

        <Input
          id="offer-min-subtotal"
          type="number"
          min={0}
          label="Min Order Subtotal (BDT, Optional)"
          value={values.minSubtotal}
          onChange={(e) =>
            onChange({ minSubtotal: e.target.value === "" ? "" : Math.max(0, Number(e.target.value)) })
          }
        />

        <Input
          id="offer-usage-limit"
          type="number"
          min={1}
          label="Total Usage Limit (Optional)"
          value={values.usageLimit}
          onChange={(e) =>
            onChange({ usageLimit: e.target.value === "" ? "" : Math.max(1, Number(e.target.value)) })
          }
        />

        <Input
          id="offer-ends-at"
          type="date"
          label="Expiry Date (Optional)"
          value={values.endsAt}
          onChange={(e) => onChange({ endsAt: e.target.value })}
        />
      </form>
    </Sheet>
  );
}

export function DeleteOfferDialog({
  code,
  deleting,
  onClose,
  onConfirm
}: {
  code: string | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={code !== null}
      onOpenChange={(next) => {
        if (!next && !deleting) onClose();
      }}
      title="Delete coupon?"
      description={code ? `Code "${code}" will no longer be redeemable.` : undefined}
      footer={
        <>
          <Button type="button" variant="outline" size="md" disabled={deleting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="danger" size="md" loading={deleting} onClick={onConfirm}>
            Delete Code
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted-foreground">
        Existing orders that redeemed this code keep their historical discount records intact.
      </p>
    </Dialog>
  );
}
