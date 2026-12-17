"use client";

import { useState, type KeyboardEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { clampQty } from "@/lib/ui/qty";
import { cn } from "@/lib/utils/cn";

export type QtyStepperProps = {
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  label?: string;
  className?: string;
};

export function QtyStepper({
  value,
  min = 1,
  max,
  onChange,
  label = "Quantity",
  className
}: QtyStepperProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (raw: unknown, inputEl?: HTMLInputElement | null) => {
    const next = clampQty(raw, min, max);
    setDraft(null);
    if (inputEl) {
      inputEl.value = String(next);
    }
    onChange(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit(event.currentTarget.value, event.currentTarget);
    }
  };

  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-surface",
        className
      )}
    >
      <button
        type="button"
        aria-label={`Decrease ${label.toLowerCase()}`}
        disabled={atMin}
        onClick={() => commit(value - 1)}
        className="inline-flex h-11 min-w-[45px] items-center justify-center rounded-l-full text-foreground cursor-pointer transition-colors duration-[var(--dur-fast)] hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus size={16} aria-hidden="true" />
      </button>

      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => commit(e.currentTarget.value, e.currentTarget)}
        onKeyDown={handleKeyDown}
        className="tabular h-11 w-12 bg-transparent text-center text-base font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      />

      <button
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={atMax}
        onClick={() => commit(value + 1)}
        className="inline-flex h-11 min-w-[45px] items-center justify-center rounded-r-full text-foreground cursor-pointer transition-colors duration-[var(--dur-fast)] hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
