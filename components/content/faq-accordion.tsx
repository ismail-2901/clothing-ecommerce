"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils/cn";

export type FaqItem = {
  category: string;
  question: string;
  answer: string;
};

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const categories = ["All", ...Array.from(new Set(items.map((item) => item.category)))];
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [openQuestion, setOpenQuestion] = useState<string | null>(
    items[0]?.question ?? null
  );

  const visibleItems =
    selectedCategory === "All"
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const grouped: Record<string, FaqItem[]> = {};
  for (const item of visibleItems) {
    (grouped[item.category] ??= []).push(item);
  }

  return (
    <div className="space-y-8">
      <div
        role="group"
        aria-label="Filter questions by category"
        className="flex flex-wrap gap-2"
      >
        {categories.map((cat) => (
          <Chip
            key={cat}
            selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </Chip>
        ))}
      </div>

      <div className="space-y-8">
        {Object.entries(grouped).map(([category, categoryItems]) => (
          <section key={category} className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {category}
            </h2>
            <div className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
              {categoryItems.map((item, idx) => {
                const isOpen = openQuestion === item.question;
                const panelId = `faq-panel-${category.toLowerCase()}-${idx}`;
                const triggerId = `faq-trigger-${category.toLowerCase()}-${idx}`;
                return (
                  <article key={item.question}>
                    <h3>
                      <button
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() =>
                          setOpenQuestion((prev) =>
                            prev === item.question ? null : item.question
                          )
                        }
                        className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground transition-colors hover:bg-muted/50 cursor-pointer sm:px-6 sm:text-base"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          size={18}
                          aria-hidden="true"
                          className={cn(
                            "shrink-0 text-muted-foreground transition-transform duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
                            isOpen && "rotate-180 text-foreground"
                          )}
                        />
                      </button>
                    </h3>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      hidden={!isOpen}
                      className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground sm:px-6"
                    >
                      {item.answer}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
