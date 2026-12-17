import type { Metadata } from "next";
import { AuthShell } from "@/components/account/auth-shell";
import { ForgotPasswordForm } from "@/components/account/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Password – Elaris",
  description: "Request a secure password reset link for your Elaris account.",
  robots: {
    index: false,
    follow: false
  }
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Forgot your password?"
      description="Enter your email address and we'll send you a secure password reset link."
      editorialBadge="Account Security"
      editorialQuote="Every detail considered—from the seams of your coat to the security of your account."
      editorialImage="/elaris-hero.jpg"
      editorialImageAlt="Elaris Dhaka atelier campaign"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
