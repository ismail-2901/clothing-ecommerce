import type { Metadata } from "next";
import { AuthShell } from "@/components/account/auth-shell";
import { ResetPasswordForm } from "@/components/account/reset-password-form";

export const metadata: Metadata = {
  title: "Set New Password – Elaris",
  description: "Choose a new password for your Elaris account.",
  robots: {
    index: false,
    follow: false
  }
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Set a new password"
      description="Choose a strong password of at least 8 characters to secure your account."
      editorialBadge="Account Security"
      editorialQuote="Resetting your password signs out older sessions automatically so your account stays protected."
      editorialImage="/elaris-women.jpg"
      editorialImageAlt="Elaris seasonal wardrobe"
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
