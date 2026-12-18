import { calculateCartTotals, type CouponRule } from "@/features/pricing/pricing";
import {
  getDistrictsForDivision,
  normalizeBdPhone,
  resolveDivision,
  type BdDivision
} from "@/lib/checkout/bd-locations";
import { formatMoney } from "@/lib/utils/money";

export type CheckoutStepId = "contact" | "address" | "delivery" | "payment";
export type CheckoutPaymentMethod = "COD" | "BKASH" | "NAGAD" | "SSLCOMMERZ";
export type CheckoutDeliverySpeed = "STANDARD" | "EXPRESS";

export type CheckoutFormData = {
  fullName: string;
  email: string;
  phone: string;
  division: BdDivision;
  district: string;
  area: string;
  address: string;
  line2: string;
  postalCode: string;
  saveInfo: boolean;
  deliverySpeed: CheckoutDeliverySpeed;
  paymentMethod: CheckoutPaymentMethod;
};

export type CheckoutFieldErrors = Partial<
  Record<"fullName" | "email" | "phone" | "division" | "district" | "address", string>
>;

export type AppliedCheckoutCoupon = {
  code: string;
  title: string;
  discountAmount: number;
};

export type CheckoutOrderSnapshotItem = {
  id?: string;
  name: string;
  sku?: string;
  color?: string;
  size?: string;
  quantity: number;
  price: number;
  lineTotal?: number;
  image?: string;
};

export type CheckoutOrderSnapshot = {
  orderNumber: string;
  status: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  area?: string;
  postalCode?: string;
  paymentMethod: string;
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  items: CheckoutOrderSnapshotItem[];
};

const LEGACY_LOCAL_KEY = "elaris_saved_checkout_info";
const SESSION_INFO_KEY = "elaris_checkout_session_info";
const LAST_ORDER_KEY = "elaris_last_order";

export const DEFAULT_CHECKOUT_FORM: CheckoutFormData = {
  fullName: "",
  email: "",
  phone: "",
  division: "Dhaka",
  district: "Dhaka",
  area: "",
  address: "",
  line2: "",
  postalCode: "",
  saveInfo: false,
  deliverySpeed: "STANDARD",
  paymentMethod: "COD"
};

export function loadCheckoutFormData(): CheckoutFormData {
  if (typeof window === "undefined") {
    return DEFAULT_CHECKOUT_FORM;
  }

  try {
    // MED-03: Ensure legacy localStorage PII is purged.
    window.localStorage.removeItem(LEGACY_LOCAL_KEY);
    const raw = window.sessionStorage.getItem(SESSION_INFO_KEY);
    if (!raw) return DEFAULT_CHECKOUT_FORM;

    const parsed = JSON.parse(raw) as Partial<CheckoutFormData & { city?: string }>;
    const division = resolveDivision(parsed.division ?? "") ?? "Dhaka";
    const districts = getDistrictsForDivision(division);
    const rawDistrict = parsed.district || parsed.city || "";
    const district = districts.includes(rawDistrict)
      ? rawDistrict
      : districts[0] ?? "Dhaka";

    return {
      ...DEFAULT_CHECKOUT_FORM,
      fullName: typeof parsed.fullName === "string" ? parsed.fullName : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      division,
      district,
      area: typeof parsed.area === "string" ? parsed.area : "",
      address: typeof parsed.address === "string" ? parsed.address : "",
      line2: typeof parsed.line2 === "string" ? parsed.line2 : "",
      postalCode: typeof parsed.postalCode === "string" ? parsed.postalCode : "",
      saveInfo: true
    };
  } catch {
    return DEFAULT_CHECKOUT_FORM;
  }
}

export function persistCheckoutSessionInfo(data: CheckoutFormData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_LOCAL_KEY);
    if (data.saveInfo) {
      window.sessionStorage.setItem(
        SESSION_INFO_KEY,
        JSON.stringify({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          division: data.division,
          district: data.district,
          area: data.area,
          address: data.address,
          line2: data.line2,
          postalCode: data.postalCode
        })
      );
    } else {
      window.sessionStorage.removeItem(SESSION_INFO_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearCheckoutSessionInfo(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_INFO_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function saveLastOrderSnapshot(snapshot: CheckoutOrderSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage errors
  }
}

export function readLastOrderSnapshot(expectedOrderId?: string | null): CheckoutOrderSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckoutOrderSnapshot>;
    if (!parsed.orderNumber) return null;
    if (expectedOrderId && parsed.orderNumber !== expectedOrderId) return null;

    return {
      orderNumber: parsed.orderNumber,
      status: parsed.status || "PENDING",
      customerName: parsed.customerName || "Customer",
      email: parsed.email || "",
      phone: parsed.phone || "",
      address: parsed.address || "",
      city: parsed.city || "Dhaka",
      area: parsed.area,
      postalCode: parsed.postalCode,
      paymentMethod: parsed.paymentMethod || "COD",
      subtotal: typeof parsed.subtotal === "number" ? parsed.subtotal : parsed.total ?? 0,
      discountTotal: typeof parsed.discountTotal === "number" ? parsed.discountTotal : 0,
      shippingFee: typeof parsed.shippingFee === "number" ? parsed.shippingFee : 0,
      total: typeof parsed.total === "number" ? parsed.total : 0,
      createdAt: parsed.createdAt || new Date().toISOString(),
      items: Array.isArray(parsed.items) ? parsed.items : []
    };
  } catch {
    return null;
  }
}

export type ValidatedCheckoutCoupon = {
  code: string;
  title: string;
  kind: CouponRule["kind"];
  value: number;
  minSubtotal: number | null;
  maxDiscount: number | null;
  discountAmount: number;
  validatedSubtotal: number;
  validatedShippingFee: number;
};

export function validateCheckoutContact(
  data: CheckoutFormData
): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};
  if (!data.fullName.trim()) {
    errors.fullName = "Please enter your full name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (!normalizeBdPhone(data.phone)) {
    errors.phone =
      "Enter a valid Bangladesh mobile number (013–019, 11 digits).";
  }
  return errors;
}

export function validateCheckoutAddress(
  data: CheckoutFormData
): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};
  if (!data.division) errors.division = "Select a division.";
  if (!data.district.trim()) errors.district = "Select a district.";
  if (!data.address.trim()) {
    errors.address = "Enter your street address, house, or flat number.";
  }
  return errors;
}

export function computeCheckoutDiscount(
  subtotal: number,
  shippingFee: number,
  coupon: ValidatedCheckoutCoupon | null
): { discountMinor: number; ineligibleReason: string | null } {
  if (!coupon) return { discountMinor: 0, ineligibleReason: null };
  if (
    subtotal === coupon.validatedSubtotal &&
    shippingFee === coupon.validatedShippingFee
  ) {
    return { discountMinor: coupon.discountAmount, ineligibleReason: null };
  }
  if (coupon.minSubtotal !== null && subtotal < coupon.minSubtotal) {
    return {
      discountMinor: 0,
      ineligibleReason: `Minimum order ${formatMoney(coupon.minSubtotal)} required for ${coupon.code}.`
    };
  }
  try {
    const pricing = calculateCartTotals({
      lines: [
        {
          id: "__cart__",
          productId: "__cart__",
          name: "Cart",
          unitPrice: subtotal,
          quantity: 1
        }
      ],
      coupon: {
        code: coupon.code,
        kind: coupon.kind,
        value: coupon.value,
        minSubtotal: coupon.minSubtotal ?? undefined,
        maxDiscount: coupon.maxDiscount ?? undefined
      },
      shippingFee
    });
    return { discountMinor: pricing.couponDiscount, ineligibleReason: null };
  } catch {
    return {
      discountMinor: 0,
      ineligibleReason: `Coupon ${coupon.code} does not apply to this order.`
    };
  }
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `chk_${crypto.randomUUID()}`;
  }
  return `chk_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}
