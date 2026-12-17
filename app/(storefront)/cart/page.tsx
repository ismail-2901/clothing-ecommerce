import type { Metadata } from "next";
import { CartPageContent } from "@/components/cart/cart-page";

export const metadata: Metadata = {
  title: "Shopping Bag – Elaris",
  description: "Review your selected Elaris garments, apply promo codes, and proceed to checkout.",
  robots: {
    index: false,
    follow: false
  }
};

export default function CartPage() {
  return <CartPageContent />;
}
