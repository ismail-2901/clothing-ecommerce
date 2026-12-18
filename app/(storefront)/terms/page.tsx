import type { Metadata } from "next";
import { PolicyContent, type PolicySection } from "@/components/content/policy-content";
import { storeConfig, storePolicies } from "@/config/store";
import { formatMoney } from "@/lib/utils/money";

export const metadata: Metadata = {
  title: "Terms and Conditions – Elaris",
  description: "Terms and conditions governing purchases and usage of Elaris.",
  alternates: {
    canonical: "/terms"
  }
};

const TERMS_SECTIONS: PolicySection[] = [
  {
    heading: "Pricing, Promotions & Server Verification",
    paragraphs: [
      "All product prices are listed in Bangladeshi Taka (BDT). Promotional codes and shipping thresholds are always validated server-side during checkout; only active, eligible codes reflected in the final checkout summary apply to an order.",
      "The ELARIS AI shopping assistant surfaces live catalog items and active policies only and cannot invent or override prices or discounts."
    ]
  },
  {
    heading: "Orders & Nationwide Fulfillment",
    paragraphs: [
      `Orders confirmed before ${storePolicies.shipping.dispatchCutoff} are dispatched the same business day. Estimated arrival is ${storePolicies.shipping.dhakaDays} within Dhaka and ${storePolicies.shipping.outsideDhakaDays} nationwide, with complimentary delivery on orders from ${formatMoney(storePolicies.shipping.freeThreshold * 100)}.`,
      "Orders may be cancelled while in Pending or Confirmed status before studio packing and courier handoff."
    ]
  },
  {
    heading: "Returns, Exchanges & Defective Items",
    paragraphs: [
      `Unworn, unwashed garments with original tags may be returned or exchanged within ${storePolicies.returns.days} days of delivery. Refunds are issued within ${storePolicies.returns.refundDays} after quality inspection.`,
      `Please report damaged or incorrect deliveries within ${storePolicies.returns.defectiveHours} hours so our team can arrange priority replacement.`
    ]
  },
  {
    heading: "Governing Store Terms",
    paragraphs: [
      `By placing an order through ${storeConfig.name}, you agree to provide accurate delivery and contact information for courier verification. Questions regarding these terms may be directed to ${storeConfig.contact.email}.`
    ]
  }
];

export default function TermsPage() {
  return (
    <PolicyContent
      title="Terms and Conditions"
      eyebrow="Terms of Service"
      description="Clear terms covering pricing integrity, nationwide fulfillment, return eligibility, and your relationship with Elaris."
      lastUpdated="2026"
      sections={TERMS_SECTIONS}
    />
  );
}
