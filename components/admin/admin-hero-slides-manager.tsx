"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, Eye, EyeOff, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { HeroSlideData } from "@/lib/cache/db-cache";
import { cn } from "@/lib/utils/cn";

type Slide = HeroSlideData;

const EMPTY_SLIDE = (num: string): Slide => ({
  id: `slide-${Date.now()}`,
  num,
  kicker: "",
  headline: ["", ""],
  subline: "",
  ctaText: "Shop Now",
  ctaHref: "/shop",
  image: "",
  alt: "",
  badgeDiscount: "",
  badgeNote: "",
  isActive: true
});

const DEFAULT_SLIDES: Slide[] = [
  {
    id: "slide-1",
    num: "01",
    kicker: "New Season '25",
    headline: ["Wear Your", "Story"],
    subline: "Minimal. Modern. Made for you.",
    ctaText: "Shop New In",
    ctaHref: "/shop",
    image: "/elaris-hero.jpg",
    alt: "Man in Elaris black sweatshirt and cap",
    badgeDiscount: "30%",
    badgeNote: "ON SELECTED ITEMS",
    isActive: true
  },
  {
    id: "slide-2",
    num: "02",
    kicker: "Spring Essentials",
    headline: ["Form &", "Function"],
    subline: "Clean lines engineered for effortless movement.",
    ctaText: "Shop Collection",
    ctaHref: "/shop?category=women",
    image: "/elaris-women.jpg",
    alt: "Woman in Elaris modern knitwear",
    badgeDiscount: "25%",
    badgeNote: "SPRING DROP",
    isActive: true
  },
  {
    id: "slide-3",
    num: "03",
    kicker: "Urban Signature",
    headline: ["Timeless", "Comfort"],
    subline: "Understated essentials designed to outlast the season.",
    ctaText: "Explore Men",
    ctaHref: "/shop?category=men",
    image: "/elaris-men.jpg",
    alt: "Man in Elaris urban streetwear",
    badgeDiscount: "20%",
    badgeNote: "LIMITED DROP",
    isActive: true
  }
];

export function AdminHeroSlidesManager({ initialSlides }: { initialSlides: Slide[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [slides, setSlides] = useState<Slide[]>(
    initialSlides.length > 0 ? initialSlides : DEFAULT_SLIDES
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const editingSlide = slides.find((s) => s.id === editingId) ?? null;

  function updateSlide(id: string, patch: Partial<Slide>) {
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function addSlide() {
    const s = EMPTY_SLIDE(String(slides.length + 1).padStart(2, "0"));
    setSlides((prev) => [...prev, s]);
    setEditingId(s.id);
  }

  function moveSlide(id: string, dir: "up" | "down") {
    setSlides((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (dir === "up" && idx <= 0) return prev;
      if (dir === "down" && idx === prev.length - 1) return prev;
      const next = [...prev];
      const swap = dir === "up" ? idx - 1 : idx + 1;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/hero-slides", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slides })
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        return toast({
          title: "Save failed",
          description: data?.error ?? "Unable to save hero slides.",
          tone: "danger"
        });
      }
      toast({ title: "Hero slides saved", description: `${slides.length} slides synced.`, tone: "success" });
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Unable to save hero slides.", tone: "danger" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Commerce"
        title="Hero Slides"
        description="Reorder campaign slides, update headlines, imagery, CTAs, and active visibility."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Hero Slides" }]}
        actions={
          <>
            <Button type="button" variant="outline" size="md" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reset</span>
            </Button>
            <Button type="button" variant="outline" size="md" onClick={addSlide}>
              <Plus size={15} aria-hidden="true" />
              <span>Add Slide</span>
            </Button>
            <Button type="button" variant="primary" size="md" loading={saving} onClick={handleSave}>
              <Save size={15} aria-hidden="true" />
              <span>Save Changes</span>
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-2.5">
          <p className="px-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Slides ({slides.length})
          </p>
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              onClick={() => setEditingId(slide.id)}
              className={cn(
                "group flex cursor-pointer items-center gap-2 rounded-[var(--radius-lg)] border p-3 transition-colors",
                editingId === slide.id
                  ? "border-accent bg-accent/8"
                  : "border-border bg-surface hover:border-border-strong"
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="tabular font-mono text-[11px] font-semibold text-muted-foreground">
                    {slide.num}
                  </span>
                  <span className="truncate text-sm font-semibold text-foreground">
                    {slide.kicker || "Untitled Slide"}
                  </span>
                  {!slide.isActive && <EyeOff size={13} aria-hidden="true" className="shrink-0 text-muted-foreground" />}
                </div>
                <p className="truncate text-xs text-muted-foreground">{slide.headline.join(" ")}</p>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Move slide up"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveSlide(slide.id, "up");
                  }}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 cursor-pointer"
                >
                  <ChevronUp size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Move slide down"
                  disabled={idx === slides.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveSlide(slide.id, "down");
                  }}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30 cursor-pointer"
                >
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Delete slide"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTargetId(slide.id);
                  }}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-danger/25 bg-danger/10 text-danger opacity-100 transition-colors hover:bg-danger/20 cursor-pointer"
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {editingSlide ? (
          <section className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="text-base font-semibold text-foreground">
                Editing: {editingSlide.kicker || "Untitled"}
              </h2>
              <button
                type="button"
                onClick={() => updateSlide(editingSlide.id, { isActive: !editingSlide.isActive })}
                className={cn(
                  "inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold cursor-pointer",
                  editingSlide.isActive
                    ? "border-success/25 bg-success/12 text-success"
                    : "border-border bg-muted text-muted-foreground"
                )}
              >
                {editingSlide.isActive ? <><Eye size={14} aria-hidden="true" /> Active</> : <><EyeOff size={14} aria-hidden="true" /> Hidden</>}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Slide Number" value={editingSlide.num} maxLength={4} onChange={(e) => updateSlide(editingSlide.id, { num: e.target.value })} />
              <Input label="Kicker" value={editingSlide.kicker} maxLength={80} onChange={(e) => updateSlide(editingSlide.id, { kicker: e.target.value })} />
              <Input label="Headline Line 1" value={editingSlide.headline[0]} maxLength={60} onChange={(e) => updateSlide(editingSlide.id, { headline: [e.target.value, editingSlide.headline[1]] })} />
              <Input label="Headline Line 2" value={editingSlide.headline[1]} maxLength={60} onChange={(e) => updateSlide(editingSlide.id, { headline: [editingSlide.headline[0], e.target.value] })} />
              <Input label="CTA Label" value={editingSlide.ctaText} onChange={(e) => updateSlide(editingSlide.id, { ctaText: e.target.value })} />
              <Input label="CTA Link" value={editingSlide.ctaHref} onChange={(e) => updateSlide(editingSlide.id, { ctaHref: e.target.value })} />
              <Input label="Image URL" value={editingSlide.image} onChange={(e) => updateSlide(editingSlide.id, { image: e.target.value })} />
              <Input label="Image Alt Text" value={editingSlide.alt} onChange={(e) => updateSlide(editingSlide.id, { alt: e.target.value })} />
              <Input label="Badge Discount" value={editingSlide.badgeDiscount} onChange={(e) => updateSlide(editingSlide.id, { badgeDiscount: e.target.value })} />
              <Input label="Badge Note" value={editingSlide.badgeNote} onChange={(e) => updateSlide(editingSlide.id, { badgeNote: e.target.value })} />
            </div>
            <Input label="Subline" value={editingSlide.subline} onChange={(e) => updateSlide(editingSlide.id, { subline: e.target.value })} />
          </section>
        ) : (
          <div className="flex min-h-[240px] items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            Select a slide from the left list to edit its content.
          </div>
        )}
      </div>

      <Dialog
        open={deleteTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetId(null);
        }}
        title="Delete slide?"
        description="Remember to save changes to publish the updated hero carousel."
        footer={
          <>
            <Button type="button" variant="outline" size="md" onClick={() => setDeleteTargetId(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              onClick={() => {
                if (deleteTargetId) {
                  setSlides((prev) => prev.filter((s) => s.id !== deleteTargetId));
                  if (editingId === deleteTargetId) setEditingId(null);
                }
                setDeleteTargetId(null);
              }}
            >
              Remove Slide
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">This removes the slide from your draft list.</p>
      </Dialog>

      <Dialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset to default slides?"
        description="Unsaved edits will be replaced by the 3 default campaign slides."
        footer={
          <>
            <Button type="button" variant="outline" size="md" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              onClick={() => {
                setSlides(DEFAULT_SLIDES);
                setEditingId(null);
                setConfirmReset(false);
              }}
            >
              Reset Defaults
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">Click Save Changes afterwards to publish the defaults.</p>
      </Dialog>
    </div>
  );
}
