import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/account/auth-shell";
import { LoginForm } from "@/components/account/login-form";
import { SocialAuthButtons } from "@/components/account/social-auth-buttons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign In – Elaris",
  description: "Sign in to manage your Elaris orders, wishlist, and account settings.",
  robots: {
    index: false,
    follow: false
  }
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Customer Portal"
      title="Welcome back"
      description="Sign in to manage your orders and saved wardrobe."
      editorialBadge="Conscious Luxury"
      editorialQuote="Wear your story. Garments crafted with patience, conscience, and quiet precision."
      editorialImage="/elaris-hero.jpg"
      editorialImageAlt="Elaris seasonal editorial campaign"
    >
      <Suspense fallback={<Skeleton className="h-11 w-full rounded-full" />}>
        <SocialAuthButtons dividerLabel="Or with email" />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-56 w-full rounded-[var(--radius-md)]" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
