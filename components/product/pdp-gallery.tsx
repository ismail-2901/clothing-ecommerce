"use client";

import type {} from "react/canary";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/utils/cn";

const BLUR_DATA_URL =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/wAARCAAIAAoDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAABgUE/8QAIRAAAQMEAgMAAAAAAAAAAAAAAQIDBAAFERIhMVH/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AmWa7Q2m1sNx2240OJbJKlDuWoAE89q1tJaNtKDMqbkvvEnBUtRJP61oooCVem0QcuH4NKKKAf//Z";

export type PdpGalleryImage = { src: string; alt: string };

export type PdpGalleryProps = {
  productSlug: string;
  productName: string;
  images: PdpGalleryImage[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
};

export function PdpGallery({
  productSlug,
  productName,
  images,
  activeIndex,
  onSelectIndex
}: PdpGalleryProps) {
  const safeImages =
    images.length > 0 ? images : [{ src: "/elaris-women.jpg", alt: productName }];
  const safeIndex = Math.min(Math.max(0, activeIndex), safeImages.length - 1);
  const hasMultiple = safeImages.length > 1;

  const trackRef = useRef<HTMLDivElement | null>(null);
  const safeIndexRef = useRef(safeIndex);
  const programmaticTargetRef = useRef<number | null>(null);
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    safeIndexRef.current = safeIndex;
  }, [safeIndex]);

  const clearProgrammaticLock = useCallback(() => {
    if (programmaticTimerRef.current) {
      clearTimeout(programmaticTimerRef.current);
      programmaticTimerRef.current = null;
    }
    programmaticTargetRef.current = null;
  }, []);

  const scrollTrackTo = useCallback(
    (nextIndex: number) => {
      const track = trackRef.current;
      if (!track || track.clientWidth <= 0) return;
      clearProgrammaticLock();
      programmaticTargetRef.current = nextIndex;
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({
        left: nextIndex * track.clientWidth,
        behavior: prefersReduced ? "auto" : "smooth"
      });
      programmaticTimerRef.current = setTimeout(clearProgrammaticLock, 700);
    },
    [clearProgrammaticLock]
  );

  const selectSlide = useCallback(
    (nextIndex: number) => {
      const wrapped = ((nextIndex % safeImages.length) + safeImages.length) % safeImages.length;
      setIsZoomed(false);
      onSelectIndex(wrapped);
      scrollTrackTo(wrapped);
    },
    [onSelectIndex, safeImages.length, scrollTrackTo]
  );

  const handleTrackScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0 || programmaticTargetRef.current !== null) return;
    const bounded = Math.min(
      Math.max(0, Math.round(track.scrollLeft / track.clientWidth)),
      safeImages.length - 1
    );
    if (bounded !== safeIndex) onSelectIndex(bounded);
  }, [onSelectIndex, safeImages.length, safeIndex]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !hasMultiple) return () => clearProgrammaticLock();

    const onScrollEnd = () => clearProgrammaticLock();
    track.addEventListener("scrollend", onScrollEnd);

    let lastWidth = track.clientWidth;
    const snapOnResize = () => {
      const w = track.clientWidth;
      if (w <= 0 || w === lastWidth) return;
      lastWidth = w;
      const idx = safeIndexRef.current;
      if (idx > 0) {
        clearProgrammaticLock();
        programmaticTargetRef.current = idx;
        track.scrollLeft = idx * w;
        programmaticTimerRef.current = setTimeout(clearProgrammaticLock, 200);
      }
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(snapOnResize);
      ro.observe(track);
    } else {
      window.addEventListener("resize", snapOnResize);
    }

    return () => {
      track.removeEventListener("scrollend", onScrollEnd);
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", snapOnResize);
      clearProgrammaticLock();
    };
  }, [clearProgrammaticLock, hasMultiple]);

  useEffect(() => {
    if (!lightboxOpen || !hasMultiple) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        selectSlide(safeIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        selectSlide(safeIndex + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hasMultiple, lightboxOpen, safeIndex, selectSlide]);

  const handleLightboxChange = (nextOpen: boolean) => {
    setLightboxOpen(nextOpen);
    if (!nextOpen) setIsZoomed(false);
  };

  const activeImage = safeImages[safeIndex];

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:gap-4">
      {hasMultiple && (
        <div
          role="group"
          aria-label="Product gallery thumbnails"
          className="hidden max-h-[640px] w-20 shrink-0 flex-col gap-2.5 overflow-y-auto pr-0.5 lg:flex"
        >
          {safeImages.map((img, idx) => {
            const selected = idx === safeIndex;
            return (
              <button
                key={`${img.src}-${idx}`}
                type="button"
                onClick={() => selectSlide(idx)}
                aria-label={`View image ${idx + 1} of ${safeImages.length}`}
                aria-pressed={selected}
                className={cn(
                  "relative aspect-[4/5] w-full shrink-0 cursor-pointer overflow-hidden rounded-[var(--radius-md)] border bg-muted transition-[border-color,opacity] duration-[var(--dur-fast)]",
                  selected
                    ? "border-foreground ring-1 ring-foreground opacity-100"
                    : "border-border opacity-70 hover:opacity-100"
                )}
              >
                <Image
                  src={img.src}
                  alt={img.alt || `${productName} view ${idx + 1}`}
                  fill
                  loading="lazy"
                  sizes="80px"
                  className="object-cover object-top"
                />
              </button>
            );
          })}
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-2">
        <div
          data-testid="pdp-gallery-stage"
          className="group relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-xl)] border border-border bg-muted"
        >
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {safeImages.map((img, idx) => {
              const isPrimary = idx === 0;
              const frame = (
                <span className="relative block h-full w-full bg-muted">
                  <Image
                    src={img.src}
                    alt={img.alt || `${productName} view ${idx + 1}`}
                    fill
                    priority={isPrimary}
                    fetchPriority={isPrimary ? "high" : undefined}
                    loading={isPrimary ? undefined : "lazy"}
                    placeholder="blur"
                    blurDataURL={BLUR_DATA_URL}
                    sizes="(min-width: 1280px) 48vw, (min-width: 1024px) 52vw, 100vw"
                    className="object-cover object-top transition-transform duration-[var(--dur-slow)] ease-[var(--ease-spring)] group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </span>
              );

              return (
                <button
                  key={`${img.src}-${idx}`}
                  type="button"
                  tabIndex={idx === safeIndex ? 0 : -1}
                  onClick={() => {
                    if (idx !== safeIndex) selectSlide(idx);
                    handleLightboxChange(true);
                  }}
                  aria-label={`Zoom ${productName} photo ${idx + 1}`}
                  className="relative h-full w-full shrink-0 snap-center cursor-zoom-in rounded-none border-0 bg-muted p-0 text-left focus-visible:outline-offset-[-4px]"
                >
                  {isPrimary ? (
                    <ViewTransition name={`product-img-${productSlug}`}>{frame}</ViewTransition>
                  ) : (
                    frame
                  )}
                </button>
              );
            })}
          </div>

          <IconButton label="Open full-size image" variant="glass" size="sm" onClick={() => handleLightboxChange(true)} className="absolute top-3 right-3 z-20">
            <Maximize2 size={17} aria-hidden="true" />
          </IconButton>

          {hasMultiple && (
            <>
              <IconButton label="Previous image" variant="glass" size="sm" onClick={() => selectSlide(safeIndex - 1)} className="absolute top-1/2 left-3 z-20 -translate-y-1/2 opacity-90 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100">
                <ChevronLeft size={18} aria-hidden="true" />
              </IconButton>
              <IconButton label="Next image" variant="glass" size="sm" onClick={() => selectSlide(safeIndex + 1)} className="absolute top-1/2 right-3 z-20 -translate-y-1/2 opacity-90 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100">
                <ChevronRight size={18} aria-hidden="true" />
              </IconButton>
              <div aria-hidden="true" className="glass-subtle tabular pointer-events-none absolute bottom-3 left-3 z-10 rounded-full px-3 py-1 text-xs font-medium text-foreground">
                {safeIndex + 1} / {safeImages.length}
              </div>
            </>
          )}
        </div>

        {hasMultiple && (
          <div role="group" aria-label="Gallery slide indicators" className="flex flex-wrap items-center justify-center gap-0.5 lg:hidden">
            {safeImages.map((img, idx) => {
              const selected = idx === safeIndex;
              return (
                <button
                  key={`dot-${img.src}-${idx}`}
                  type="button"
                  onClick={() => selectSlide(idx)}
                  aria-label={`Show image ${idx + 1} of ${safeImages.length}`}
                  aria-pressed={selected}
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full"
                >
                  <span aria-hidden="true" className={cn("h-2 rounded-full transition-[width,background-color] duration-[var(--dur-fast)]", selected ? "w-6 bg-foreground" : "w-2 bg-border-strong/70")} />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Dialog
        open={lightboxOpen}
        onOpenChange={handleLightboxChange}
        title={productName}
        description={hasMultiple ? `Photo ${safeIndex + 1} of ${safeImages.length}` : "High-resolution view"}
        className="w-[min(calc(100vw-2rem),56rem)]"
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {hasMultiple && (
                <>
                  <IconButton label="Previous photo" variant="outline" size="sm" onClick={() => selectSlide(safeIndex - 1)}>
                    <ChevronLeft size={18} aria-hidden="true" />
                  </IconButton>
                  <span className="tabular min-w-[3.5rem] text-center text-xs font-medium text-muted-foreground">
                    {safeIndex + 1} / {safeImages.length}
                  </span>
                  <IconButton label="Next photo" variant="outline" size="sm" onClick={() => selectSlide(safeIndex + 1)}>
                    <ChevronRight size={18} aria-hidden="true" />
                  </IconButton>
                </>
              )}
            </div>
            <IconButton label={isZoomed ? "Reset zoom" : "Zoom in image"} variant="outline" size="sm" aria-pressed={isZoomed} onClick={() => setIsZoomed((z) => !z)}>
              {isZoomed ? <ZoomOut size={18} aria-hidden="true" /> : <ZoomIn size={18} aria-hidden="true" />}
            </IconButton>
          </div>
        }
      >
        {lightboxOpen && activeImage && (
          <div className="relative mx-auto aspect-[4/5] max-h-[64dvh] w-full max-w-2xl overflow-hidden rounded-[var(--radius-lg)] bg-muted">
            <button
              type="button"
              onClick={() => setIsZoomed((z) => !z)}
              aria-label={isZoomed ? "Zoom out image" : "Zoom in image"}
              aria-pressed={isZoomed}
              className={cn("relative h-full w-full rounded-none border-0 bg-muted p-0", isZoomed ? "cursor-zoom-out" : "cursor-zoom-in")}
            >
              <Image
                src={activeImage.src}
                alt={activeImage.alt || productName}
                fill
                sizes="90vw"
                className={cn("object-contain transition-transform duration-[var(--dur-slow)] ease-[var(--ease-spring)] motion-reduce:transition-none", isZoomed ? "scale-150" : "scale-100")}
              />
            </button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
