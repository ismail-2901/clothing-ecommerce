"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
};

export type TabsProps = {
  tabs: TabItem[];
  defaultId?: string;
  className?: string;
};

export function Tabs({ tabs, defaultId, className }: TabsProps) {
  const baseId = useId();
  const initialId =
    defaultId && tabs.some((t) => t.id === defaultId)
      ? defaultId
      : (tabs[0]?.id ?? "");
  const [activeId, setActiveId] = useState(initialId);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (tabs.length === 0) return null;

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setActiveId(tabs[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div
        role="tablist"
        className="flex flex-wrap items-center gap-1 border-b border-border"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === activeTab.id;
          const tabId = `${baseId}-tab-${tab.id}`;
          const panelId = `${baseId}-panel-${tab.id}`;

          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={cn(
                "relative inline-flex min-h-[44px] items-center justify-center rounded-none px-4 text-sm font-medium cursor-pointer select-none",
                "transition-colors duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
                selected
                  ? "text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:rounded-full after:bg-accent"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div
        id={`${baseId}-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeTab.id}`}
        tabIndex={0}
        className="text-sm text-foreground leading-relaxed"
      >
        {activeTab.content}
      </div>
    </div>
  );
}
