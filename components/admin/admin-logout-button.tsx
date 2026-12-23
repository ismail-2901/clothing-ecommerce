"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { signOut } from "@/lib/auth/client";
import { cn } from "@/lib/utils/cn";

export function AdminLogoutButton({ compact = false }: { compact?: boolean } = {}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      const result = await signOut();
      if (result?.error) {
        toast({
          title: "Could not lock admin",
          description: result.error.message || "Please try again.",
          tone: "danger"
        });
        return;
      }
      await fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => null);
      router.refresh();
    } catch {
      toast({
        title: "Network error",
        description: "Unable to complete sign-out right now.",
        tone: "danger"
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      title={compact ? "Lock Admin" : undefined}
      aria-label="Lock Admin"
      className={cn(
        "flex min-h-[44px] items-center rounded-[var(--radius-sm)] text-danger transition-colors hover:bg-danger/10 disabled:opacity-60 cursor-pointer",
        compact
          ? "mx-auto w-11 justify-center"
          : "w-full gap-2 px-3 text-sm font-medium text-left"
      )}
    >
      {loading ? <Spinner size="sm" /> : <LogOut size={16} aria-hidden="true" />}
      {!compact && <span>Lock Admin</span>}
    </button>
  );
}
