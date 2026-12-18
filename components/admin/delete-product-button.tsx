"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useToast } from "@/components/ui/toast";

export function DeleteProductButton({
  productId,
  productName,
  redirectTo
}: {
  productId: string;
  productName: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        toast({
          title: "Delete failed",
          description: err?.error ?? "Unable to delete this product.",
          tone: "danger"
        });
        return;
      }
      setOpen(false);
      toast({
        title: "Product deleted",
        description: `${productName} was moved to trash.`,
        tone: "success"
      });
      if (redirectTo) {
        router.push(redirectTo);
      } else {
        router.refresh();
      }
    } catch {
      toast({
        title: "Network error",
        description: "Unable to delete product right now.",
        tone: "danger"
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <IconButton
        label={`Delete ${productName}`}
        variant="outline"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:border-danger/40 hover:text-danger"
      >
        <Trash2 size={16} aria-hidden="true" />
      </IconButton>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && !loading) setOpen(false);
        }}
        title="Delete product?"
        description={`"${productName}" will be hidden from the storefront immediately.`}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={loading}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              loading={loading}
              onClick={handleDelete}
            >
              Delete Product
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Soft-deleted products preserve historical order records and can be restored in the database if needed.
        </p>
      </Dialog>
    </>
  );
}
