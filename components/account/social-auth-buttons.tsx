"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { getSafeCallbackUrl } from "@/lib/utils/url";

function isProviderEnabled(value: string | undefined): boolean {
  return Boolean(value && value !== "false" && value !== "0");
}

export function SocialAuthButtons({ dividerLabel = "Or continue with email" }: { dividerLabel?: string }) {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [loadingProvider, setLoadingProvider] = useState<"google" | "github" | null>(null);

  const googleEnabled = isProviderEnabled(process.env.NEXT_PUBLIC_GOOGLE_ENABLED);
  const githubEnabled = isProviderEnabled(process.env.NEXT_PUBLIC_GITHUB_ENABLED);

  async function handleSocial(provider: "google" | "github") {
    setLoadingProvider(provider);
    const rawCallback = searchParams.get("callbackUrl") ?? searchParams.get("next");
    const callbackURL = getSafeCallbackUrl(rawCallback, "/account");

    try {
      const result = await signIn.social({
        provider,
        callbackURL
      });
      if (result?.error) {
        setLoadingProvider(null);
        toast({
          title: "Social sign-in unavailable",
          description: result.error.message || "Please try signing in with email.",
          tone: "danger"
        });
      }
    } catch {
      setLoadingProvider(null);
      toast({
        title: "Connection error",
        description: "Could not start social sign-in. Please try again.",
        tone: "danger"
      });
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          size="md"
          loading={loadingProvider === "google"}
          disabled={!googleEnabled || loadingProvider !== null}
          onClick={() => handleSocial("google")}
          title={!googleEnabled ? "Google sign-in not configured" : "Continue with Google"}
          className="w-full"
        >
          {loadingProvider !== "google" && (
            <svg
              className="h-4 w-4 shrink-0 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.94 2.3-2 3.01v2.5h3.23c1.89-1.74 2.98-4.3 2.98-7.33 0-.37-.04-.74-.1-1.1zM12.17 22c2.7 0 4.96-.9 6.62-2.47l-3.23-2.5c-.9.6-2.04.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.22v2.58A9.99 9.99 0 0 0 12.17 22zm-5.61-8.14a6 6 0 0 1 0-3.72V7.56H3.22a10 10 0 0 0 0 8.88l3.34-2.58zm5.61-7.85c1.47 0 2.79.51 3.83 1.5l2.87-2.87C17.13 2.99 14.87 2 12.17 2a9.99 9.99 0 0 0-8.95 5.56l3.34 2.58c.79-2.37 3-4.13 5.61-4.13z" />
            </svg>
          )}
          <span>Google</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="md"
          loading={loadingProvider === "github"}
          disabled={!githubEnabled || loadingProvider !== null}
          onClick={() => handleSocial("github")}
          title={!githubEnabled ? "GitHub sign-in not configured" : "Continue with GitHub"}
          className="w-full"
        >
          {loadingProvider !== "github" && (
            <svg
              className="h-4 w-4 shrink-0 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 2C6.48 2 2 6.58 2 12.22c0 4.51 2.87 8.33 6.84 9.68.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.22C22 6.58 17.52 2 12 2z" />
            </svg>
          )}
          <span>GitHub</span>
        </Button>
      </div>

      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-border" />
        <span className="absolute bg-surface px-3 text-xs uppercase tracking-[0.12em] text-muted-foreground">
          {dividerLabel}
        </span>
      </div>
    </div>
  );
}
