"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, MessageSquare, Star, Trash2 } from "lucide-react";
import { AdminDataTable } from "@/components/admin/admin-data-table";
import { AdminKpiCard } from "@/components/admin/admin-kpi-card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";

type ReviewItem = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  isVisible: boolean;
  createdAt: Date | string;
  product: { name: string; slug: string };
  user: { name: string | null; email: string } | null;
};

export function AdminReviewsManager({ initialReviews }: { initialReviews: ReviewItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "HIDDEN">("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReviewItem | null>(null);

  const publishedCount = initialReviews.filter((r) => r.isVisible).length;
  const hiddenCount = initialReviews.length - publishedCount;
  const avgRating =
    initialReviews.length > 0
      ? (initialReviews.reduce((s, r) => s + r.rating, 0) / initialReviews.length).toFixed(1)
      : "0.0";

  const filtered = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return initialReviews.filter((r) => {
      const okStatus =
        statusFilter === "ALL" ||
        (statusFilter === "PUBLISHED" ? r.isVisible : !r.isVisible);
      const okText =
        !needle ||
        r.product.name.toLowerCase().includes(needle) ||
        Boolean(r.title?.toLowerCase().includes(needle)) ||
        Boolean(r.body?.toLowerCase().includes(needle)) ||
        Boolean(r.user?.email.toLowerCase().includes(needle));
      return okStatus && okText;
    });
  }, [initialReviews, searchTerm, statusFilter]);

  async function toggleVisibility(review: ReviewItem) {
    setUpdatingId(review.id);
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVisible: !review.isVisible })
      });
      if (!res.ok) {
        return toast({ title: "Update failed", description: "Could not change visibility.", tone: "danger" });
      }
      toast({
        title: review.isVisible ? "Review hidden" : "Review published",
        description: review.product.name,
        tone: "success"
      });
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Unable to update review.", tone: "danger" });
    } finally {
      setUpdatingId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setUpdatingId(deleteTarget.id);
    try {
      const res = await fetch(`/api/admin/reviews/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        return toast({ title: "Delete failed", description: "Could not delete review.", tone: "danger" });
      }
      toast({ title: "Review deleted", description: deleteTarget.product.name, tone: "success" });
      setDeleteTarget(null);
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Unable to delete review.", tone: "danger" });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Customers"
        title="Reviews"
        description="Moderate published product feedback and hide spam or policy violations."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Reviews" }]}
      />

      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <AdminKpiCard label="Total Reviews" value={initialReviews.length} icon={<MessageSquare size={17} />} />
        <AdminKpiCard label="Average Rating" value={`${avgRating} / 5`} tone="accent" icon={<Star size={17} />} />
        <AdminKpiCard label="Published" value={publishedCount} tone="success" />
        <AdminKpiCard label="Hidden" value={hiddenCount} tone="warning" />
      </section>

      <AdminDataTable
        toolbar={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Input
                id="reviews-search"
                aria-label="Search reviews"
                placeholder="Search product, author, or text…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(["ALL", "PUBLISHED", "HIDDEN"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "inline-flex min-h-[44px] items-center rounded-full border px-3.5 text-xs font-semibold cursor-pointer",
                    statusFilter === st
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        }
        isEmpty={filtered.length === 0}
        empty={<EmptyState icon={MessageSquare} title="No reviews found" description="Customer product reviews will appear here." />}
        desktopTable={
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Author</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Feedback</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <Link href={`/products/${r.product.slug}`} target="_blank" className="font-medium text-foreground hover:text-accent hover:underline">
                      {r.product.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <p className="font-medium text-foreground">{r.user?.name || "Verified Buyer"}</p>
                    <p>{r.user?.email || "—"}</p>
                  </td>
                  <td className="tabular px-4 py-3 font-semibold text-foreground">{r.rating} ★</td>
                  <td className="max-w-xs px-4 py-3 text-xs">
                    {r.title && <p className="font-semibold text-foreground">{r.title}</p>}
                    <p className="line-clamp-2 text-muted-foreground">{r.body || "—"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", r.isVisible ? "border-success/25 bg-success/12 text-success" : "border-warning/25 bg-warning/10 text-warning")}>
                      {r.isVisible ? "Published" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <IconButton label={r.isVisible ? "Hide review" : "Publish review"} variant="ghost" disabled={updatingId === r.id} onClick={() => toggleVisibility(r)}>
                        {r.isVisible ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                      </IconButton>
                      <IconButton label="Delete review" variant="ghost" disabled={updatingId === r.id} onClick={() => setDeleteTarget(r)} className="text-danger hover:bg-danger/10">
                        <Trash2 size={15} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        mobileCards={
          <>
            {filtered.map((r) => (
              <article key={r.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{r.product.name}</p>
                    <p className="text-xs text-muted-foreground">{r.user?.name || "Buyer"} · <span className="tabular font-semibold text-foreground">{r.rating} ★</span></p>
                  </div>
                  <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold", r.isVisible ? "border-success/25 bg-success/12 text-success" : "border-warning/25 bg-warning/10 text-warning")}>
                    {r.isVisible ? "Live" : "Hidden"}
                  </span>
                </div>
                {r.body && <p className="text-xs text-muted-foreground line-clamp-2">{r.body}</p>}
                <div className="flex justify-end gap-1">
                  <Button type="button" variant="outline" size="sm" disabled={updatingId === r.id} onClick={() => toggleVisibility(r)}>
                    {r.isVisible ? "Hide" : "Publish"}
                  </Button>
                  <IconButton label="Delete review" variant="ghost" onClick={() => setDeleteTarget(r)} className="text-danger hover:bg-danger/10">
                    <Trash2 size={15} aria-hidden="true" />
                  </IconButton>
                </div>
              </article>
            ))}
          </>
        }
      />

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !updatingId) setDeleteTarget(null);
        }}
        title="Delete review?"
        description={deleteTarget ? `Remove feedback on "${deleteTarget.product.name}".` : undefined}
        footer={
          <>
            <Button type="button" variant="outline" size="md" disabled={Boolean(updatingId)} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="danger" size="md" loading={Boolean(updatingId)} onClick={confirmDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">This soft-deletes the review from the storefront product page.</p>
      </Dialog>
    </div>
  );
}
