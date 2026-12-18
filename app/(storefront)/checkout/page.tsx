import type { Metadata } from "next";
import { CheckoutShell } from "@/components/checkout/checkout-shell";

export const metadata: Metadata = {
  title: "Checkout – Elaris",
  description: "Complete your Elaris order with nationwide delivery across Bangladesh.",
  robots: {
    index: false,
    follow: false
  }
};

export default function CheckoutPage() {
  return (
    <div className="container-shell py-8 sm:py-12">
      <CheckoutShell />
    </div>
  );
}
