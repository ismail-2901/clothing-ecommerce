import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/account/auth-shell";
import { RegisterForm } from "@/components/account/register-form";
import { SocialAuthButtons } from "@/components/account/social-auth-buttons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Create Account – Elaris",
  description: "Create an Elaris account to save pieces, speed through checkout, and track deliveries.",
  robots: {
    index: false,
    follow: false
  }
};

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="New Member"
      title="Create your account"
      description="Save personal favorites to your wishlist, speed through checkout, and track live deliveries."
      editorialBadge="Member Privileges"
      editorialQuote="Join a circle dedicated to enduring tailoring and effortless wardrobe curation."
      editorialImage="/elaris-women.jpg"
      editorialImageAlt="Elaris atelier lookbook"
      highlights={[
        "Early access to limited seasonal lookbook drops",
        "Priority 48-hour delivery across Dhaka & nationwide courier",
        "Saved addresses, order receipts, and curated wishlist sync"
      ]}
    >
      <Suspense fallback={<Skeleton className="h-11 w-full rounded-full" />}>
        <SocialAuthButtons dividerLabel="Or register with email" />
      </Suspense>

      <RegisterForm />
    </AuthShell>
  );
}
