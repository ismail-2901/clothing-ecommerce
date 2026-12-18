import type { BulkInventoryResult } from "@/app/api/admin/inventory/bulk/route";

export type AdminInventoryRow = {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage?: string;
  sku: string;
  color: string;
  size: string;
  stock: number;
  reserved: number;
  price: number;
  isAvailable: boolean;
};

export type InventorySortField = "name" | "sku" | "stock" | "available";
export type BulkConfirmMode = "ADD" | "SET";

export type BulkConfirmState = {
  mode: BulkConfirmMode;
  quantity: number;
  reason: string;
  eligible: Array<{ variant: AdminInventoryRow; newStock: number }>;
  ineligible: Array<{ variant: AdminInventoryRow; reason: string }>;
};

export type BulkExecutionState = {
  total: number;
  succeeded: number;
  failed: number;
  results: BulkInventoryResult[];
};
