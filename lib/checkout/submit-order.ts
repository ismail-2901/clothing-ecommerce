import type { CartItem } from "@/features/cart/cart";
import { normalizeBdPhone } from "@/lib/checkout/bd-locations";
import {
  saveLastOrderSnapshot,
  type CheckoutFormData,
  type ValidatedCheckoutCoupon
} from "@/lib/checkout/checkout-session";

export type SubmitOrderInput = {
  formData: CheckoutFormData;
  items: CartItem[];
  appliedCoupon: ValidatedCheckoutCoupon | null;
  subtotalMinor: number;
  discountMinor: number;
  shippingFeeMinor: number;
  grandTotalMinor: number;
  idempotencyKey: string;
};

export type SubmitOrderResult =
  | { ok: true; orderNumber: string; paymentUrl: string | null }
  | { ok: false; error: string; status: number };

type ApiOrderResponse = {
  error?: string;
  orderId?: string;
  orderNumber?: string;
  status?: string;
  grandTotal?: number;
  paymentUrl?: string | null;
};

export async function submitCheckoutOrder(
  input: SubmitOrderInput
): Promise<SubmitOrderResult> {
  const {
    formData,
    items,
    appliedCoupon,
    subtotalMinor,
    discountMinor,
    shippingFeeMinor,
    grandTotalMinor,
    idempotencyKey
  } = input;

  const normalizedPhone = normalizeBdPhone(formData.phone);
  if (!normalizedPhone) {
    return {
      ok: false,
      error: "Please enter a valid Bangladesh mobile number.",
      status: 422
    };
  }

  const areaComposed = [formData.area.trim(), formData.division]
    .filter(Boolean)
    .join(", ");

  const response = await fetch("/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey
    },
    body: JSON.stringify({
      email: formData.email.trim(),
      phone: normalizedPhone,
      deliveryAddress: {
        name: formData.fullName.trim(),
        line1: formData.address.trim(),
        line2: formData.line2.trim() || undefined,
        city: formData.district.trim(),
        area: areaComposed || undefined,
        postalCode: formData.postalCode.trim() || undefined,
        country: "BD"
      },
      paymentProvider: formData.paymentMethod,
      couponCode:
        appliedCoupon && discountMinor > 0 ? appliedCoupon.code : undefined,
      cartItems: items
        .filter((item) => Boolean(item.variantId))
        .map((item) => ({ variantId: item.variantId!, quantity: item.quantity }))
    })
  });

  const result = (await response.json().catch(() => null)) as ApiOrderResponse | null;
  if (!response.ok || !result) {
    return {
      ok: false,
      error:
        result?.error ||
        "Unable to place your order. Please review your details.",
      status: response.status
    };
  }

  const orderNumber = result.orderNumber || result.orderId || "";
  const confirmedTotal =
    typeof result.grandTotal === "number" ? result.grandTotal : grandTotalMinor;

  saveLastOrderSnapshot({
    orderNumber,
    status: result.status || "PENDING",
    customerName: formData.fullName.trim(),
    email: formData.email.trim(),
    phone: normalizedPhone,
    address: [formData.address.trim(), formData.line2.trim()]
      .filter(Boolean)
      .join(", "),
    city: formData.district.trim(),
    area: areaComposed || undefined,
    postalCode: formData.postalCode.trim() || undefined,
    paymentMethod: formData.paymentMethod,
    subtotal: subtotalMinor,
    discountTotal: discountMinor,
    shippingFee: shippingFeeMinor,
    total: confirmedTotal,
    createdAt: new Date().toISOString(),
    items: items.map((item) => ({
      name: item.name,
      sku: item.sku,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
      price: item.unitPrice ?? item.price,
      image: item.image
    }))
  });

  return {
    ok: true,
    orderNumber,
    paymentUrl: result.paymentUrl ?? null
  };
}
