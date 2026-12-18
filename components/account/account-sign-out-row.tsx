"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, LogOut } from "lucide-react";
import { signOut } from "@/lib/auth/client";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";

type SignOutResponse = { error?: { message?: string } | null } | undefined;

export async function performSignOut({
  signOutFn,
  onSuccess,
  onError
}: {
  signOutFn: () => Promise<SignOutResponse>;
  onSuccess: () => void;
  onError: (message?: string) => void;
}): Promise<boolean> {
  try {
    const result = await signOutFn();
    if (result?.error) {
      onError(result.error.message || "Please try again.");
      return false;
    }
    onSuccess();
    return true;
  } catch {
    onError("Please try again.");
    return false;
  }
}

export function AccountSignOutRow() {
  const router = useRouter();
  const { toast } = useToast();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);

    await performSignOut({
      signOutFn: () => signOut(),
      onSuccess: () => {
        toast({
          title: "Signed out",
          description: "You have been signed out safely.",
          tone: "neutral"
        });
        router.push("/");
        router.refresh();
      },
      onError: (message) => {
        setSigningOut(false);
        toast({
          title: "Sign out failed",
          description: message || "Please try again.",
          tone: "danger"
        });
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      aria-busy={signingOut || undefined}
      className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-[var(--dur-fast)] hover:bg-muted/60 active:bg-muted disabled:pointer-events-none disabled:opacity-60"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-muted text-danger"
        >
          {signingOut ? <Spinner size="sm" /> : <LogOut size={16} />}
        </span>
        <span className="truncate text-sm font-medium text-danger">
          {signingOut ? "Signing out…" : "Sign out"}
        </span>
      </span>
      <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
    </button>
  );
}
