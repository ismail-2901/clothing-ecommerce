"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import type { HeroSlideData } from "@/lib/cache/db-cache";
import { useMediaQuery } from "@/lib/ui/use-media-query";
import { cn } from "@/lib/utils/cn";

type Slide = HeroSlideData;

export function shouldAutoplayHero({
  reducedMotion,
  hasInteracted
}: {
  reducedMotion: boolean;
  hasInteracted: boolean;
}) {
  return !reducedMotion && hasInteracted;
}

const DEFAULT_SLIDES: Slide[] = [
  {
    id: "slide-1",
    num: "01",
    kicker: "New Season '25",
    headline: ["Wear Your", "Story"],
    subline:
      "Minimalist architecture and breathable luxury textiles engineered for modern presence.",
    ctaText: "Shop New In",
    ctaHref: "/shop",
    image: "/elaris-hero.jpg",
    alt: "Model in Elaris black sweatshirt and cap",
    badgeDiscount: "30%",
    badgeNote: "Selected Items",
    isActive: true
  },
  {
    id: "slide-2",
    num: "02",
    kicker: "Spring Essentials",
    headline: ["Form &", "Function"],
    subline:
      "Clean lines, tactile knitwear, and effortless drape tailored for everyday elegance.",
    ctaText: "Shop Collection",
    ctaHref: "/shop?category=women",
    image: "/elaris-women.jpg",
    alt: "Woman in Elaris modern knitwear",
    badgeDiscount: "25%",
    badgeNote: "Spring Capsule",
    isActive: true
  },
  {
    id: "slide-3",
    num: "03",
    kicker: "Urban Signature",
    headline: ["Timeless", "Comfort"],
    subline:
      "Understated streetwear essentials and heavyweight fleece designed to endure.",
    ctaText: "Explore Men",
    ctaHref: "/shop?category=men",
    image: "/elaris-men.jpg",
    alt: "Man in Elaris urban streetwear",
    badgeDiscount: "20%",
    badgeNote: "Signature Drop",
    isActive: true
  }
];

export function HeroSlider({ slides: propSlides }: { slides?: Slide[] }) {
  const slides = propSlides && propSlides.length > 0 ? propSlides : DEFAULT_SLIDES;
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const [current, setCurrent] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  const safeCurrent = current < slides.length ? current : 0;

  const prevSlide = useCallback(() => {
    setHasInteracted(true);
    setCurrent((c) => {
      const idx = c < slides.length ? c : 0;
      return idx === 0 ? slides.length - 1 : idx - 1;
    });
  }, [slides.length]);

  const nextSlide = useCallback(() => {
    setHasInteracted(true);
    setCurrent((c) => {
      const idx = c < slides.length ? c : 0;
      return idx >= slides.length - 1 ? 0 : idx + 1;
    });
  }, [slides.length]);

  const selectSlide = useCallback((index: number) => {
    setHasInteracted(true);
    setCurrent(index);
  }, []);

  useEffect(() => {
    if (!shouldAutoplayHero({ reducedMotion, hasInteracted }) || slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((c) => (c >= slides.length - 1 ? 0 : c + 1));
    }, 10000);
    return () => clearInterval(timer);
  }, [hasInteracted, reducedMotion, slides.length]);

  const active = slides[safeCurrent];

  return (
    <section
      className="elaris-hero w-full border-b border-border bg-background"
      aria-label="Hero slider"
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`Slide ${safeCurrent + 1} of ${slides.length}: ${active.kicker} — ${active.headline.join(" ")}`}
      </div>

      <div className="grid grid-cols-1 items-stretch lg:min-h-[min(78vh,780px)] lg:grid-cols-[1.08fr_1fr]">
        {/* Editorial Copy Column */}
        <div className="flex flex-col justify-between px-4 py-7 sm:px-6 sm:py-10 lg:border-r lg:border-border lg:py-14 lg:pr-12 lg:pl-[max(32px,calc((100vw-1320px)/2))]">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                {active.kicker}
              </span>
              {active.badgeDiscount && (
                <Badge
                  variant="outline"
                  className="border-border-strong bg-surface text-foreground"
                >
                  <Sparkles size={11} className="text-accent" aria-hidden="true" />
                  <span>
                    Up to {active.badgeDiscount} Off · {active.badgeNote}
                  </span>
                </Badge>
              )}
            </div>

            <h1 className="font-display mb-4 text-[2.5rem] leading-[1.02] tracking-[-0.025em] text-foreground sm:text-5xl lg:text-6xl xl:text-[4.5rem]">
              <span className="block">{active.headline[0]}</span>
              <span className="block italic text-muted-foreground">{active.headline[1]}</span>
            </h1>

            <p className="mb-7 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              {active.subline}
            </p>

            <div>
              <Button asChild variant="primary" size="lg">
                <Link href={active.ctaHref}>
                  <span>{active.ctaText}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="mt-8 hidden items-center justify-between border-t border-border pt-5 text-xs uppercase tracking-[0.16em] text-muted-foreground lg:flex">
            <span className="tabular font-semibold text-foreground">
              {String(safeCurrent + 1).padStart(2, "0")} /{" "}
              {String(slides.length).padStart(2, "0")}
            </span>
            <span>{active.kicker}</span>
          </div>
        </div>

        {/* Campaign Visual Column */}
        <div className="relative order-first h-[min(115vw,440px)] min-h-[380px] w-full overflow-hidden bg-muted sm:h-[500px] lg:order-last lg:h-auto lg:min-h-[600px]">
          <Image
            src={active.image}
            alt={active.alt}
            fill
            className="object-cover object-top transition-opacity duration-500 ease-[var(--ease-spring)]"
            priority
            fetchPriority="high"
            sizes="(min-width: 1024px) 50vw, 100vw"
          />

          {slides.length > 1 && (
            <div
              role="group"
              aria-label="Hero slide controls"
              className="glass-strong absolute right-3.5 bottom-3.5 z-10 flex max-w-[calc(100%-1.75rem)] items-center gap-1 rounded-full px-1.5 py-1 sm:right-5 sm:bottom-5"
            >
              <IconButton
                label="Previous slide"
                size="sm"
                variant="ghost"
                onClick={prevSlide}
              >
                <ArrowLeft size={16} aria-hidden="true" />
              </IconButton>

              {slides.length <= 4 ? (
                <div className="flex items-center gap-1">
                  {slides.map((s, idx) => {
                    const isActive = idx === safeCurrent;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => selectSlide(idx)}
                        aria-label={`Slide ${s.num}: ${s.kicker}`}
                        aria-current={isActive ? "true" : undefined}
                        className={cn(
                          "tabular inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full px-2.5 text-xs font-semibold tracking-wider transition-colors",
                          isActive
                            ? "bg-foreground text-background"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        {s.num}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="tabular px-3 text-xs font-semibold tracking-wider text-foreground">
                  {safeCurrent + 1} / {slides.length}
                </span>
              )}

              <IconButton
                label="Next slide"
                size="sm"
                variant="ghost"
                onClick={nextSlide}
              >
                <ArrowRight size={16} aria-hidden="true" />
              </IconButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
