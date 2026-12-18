import type { Metadata } from "next";
import { PolicyContent, type PolicySection } from "@/components/content/policy-content";
import { storeConfig } from "@/config/store";

export const metadata: Metadata = {
  title: "Privacy Policy – Elaris",
  description: "Learn how Elaris protects and handles your personal information.",
  alternates: {
    canonical: "/privacy"
  }
};

const PRIVACY_SECTIONS: PolicySection[] = [
  {
    heading: "Information We Collect",
    paragraphs: [
      "When you place an order, create an account, or contact client services, Elaris collects only the details needed to fulfill your purchase and support your account—such as your name, email address, delivery phone number, and Bangladesh shipping address.",
      "Guest tracking links conceal personal contact information from public view unless verified by an authenticated account or matching order session cookie."
    ]
  },
  {
    heading: "How Your Data Is Used",
    paragraphs: [
      "Your information is used strictly to verify orders, coordinate nationwide courier dispatch, process eligible returns or refunds, send transactional order updates, and improve catalog sizing and styling assistance.",
      "We do not sell or rent customer contact details to third-party data brokers."
    ]
  },
  {
    heading: "Payments & Security",
    paragraphs: [
      "Cash on Delivery (COD) and supported digital payment callbacks are verified server-side. Sensitive credentials and authentication tokens are transmitted over HTTPS and protected with hashed verification and HTTP-only session cookies."
    ]
  },
  {
    heading: "Your Rights & Contact",
    paragraphs: [
      `You may review, update, or request deletion of your saved profile and address details at any time from your Account area or by writing to ${storeConfig.contact.email}.`,
      `Studio correspondence: ${storeConfig.name}, ${storeConfig.contact.address}.`
    ]
  }
];

export default function PrivacyPage() {
  return (
    <PolicyContent
      title="Privacy Policy"
      eyebrow="Privacy & Data Care"
      description="How Elaris collects, safeguards, and limits the use of personal information across orders, accounts, and customer support."
      lastUpdated="2026"
      sections={PRIVACY_SECTIONS}
    />
  );
}
