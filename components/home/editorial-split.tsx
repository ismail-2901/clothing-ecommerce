import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const EDITORIAL_FEATURES = [
  {
    kicker: "New Capsule",
    title: "The Feminine Silhouette",
    description:
      "Minimal drape, clean tailoring, and tactile knitwear engineered for modern presence.",
    cta: "Shop Women",
    href: "/shop?category=women",
    image: "/elaris-women.jpg",
    alt: "Women's editorial lookbook apparel",
    objectPosition: "object-[center_18%]"
  },
  {
    kicker: "Signature Drop",
    title: "Urban Architecture",
    description:
      "Heavyweight fleece, boxy proportions, and structured essentials designed to endure.",
    cta: "Shop Men",
    href: "/shop?category=men",
    image: "/elaris-men.jpg",
    alt: "Men's editorial streetwear apparel",
    objectPosition: "object-[center_16%]"
  }
];

export function EditorialSplit() {
  return (
    <section
      aria-labelledby="home-editorial-heading"
      className="border-b border-border bg-surface py-12 sm:py-16"
    >
      <div className="container-shell space-y-8 sm:space-y-10">
        <div className="mx-auto max-w-xl space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Curated Editorial
          </p>
          <h2
            id="home-editorial-heading"
            className="font-display text-[1.75rem] leading-[1.1] tracking-[-0.02em] text-foreground sm:text-4xl"
          >
            Form, Function &amp; Fluidity
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Designed with architectural precision and breathable textiles for effortless transition
            from daylight to evening.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {EDITORIAL_FEATURES.map((feature) => (
            <article
              key={feature.href}
              className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-background"
            >
              <Link
                href={feature.href}
                className="relative aspect-[4/5] w-full overflow-hidden bg-muted"
                aria-label={feature.title}
              >
                <Image
                  src={feature.image}
                  alt={feature.alt}
                  fill
                  className={`object-cover ${feature.objectPosition} transition-transform duration-500 ease-[var(--ease-spring)] group-hover:scale-[1.03]`}
                  sizes="(min-width: 768px) 50vw, 100vw"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between gap-5 bg-background p-6 sm:p-8">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {feature.kicker}
                  </p>
                  <h3 className="font-display text-[1.75rem] leading-[1.1] tracking-[-0.015em] text-foreground sm:text-[2rem]">
                    {feature.title}
                  </h3>
                  <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>

                <div>
                  <Button asChild variant="outline" size="md">
                    <Link href={feature.href}>
                      <span>{feature.cta}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
