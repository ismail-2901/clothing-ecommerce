import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type RatingProps = {
  value: number;
  count?: number;
  className?: string;
};

export function Rating({ value, count, className }: RatingProps) {
  const clamped = Math.max(0, Math.min(5, Number.isFinite(value) ? value : 0));
  const rounded = Math.round(clamped * 2) / 2;
  const label = `Rated ${Number.isInteger(clamped) ? clamped : clamped.toFixed(1)} out of 5`;

  return (
    <div
      role="img"
      aria-label={label}
      className={cn("inline-flex items-center gap-1.5", className)}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFull = star <= Math.floor(rounded);
          const isHalf = !isFull && star - 0.5 === rounded;
          return (
            <span key={star} className="relative inline-flex h-[15px] w-[15px]">
              <Star
                size={15}
                className={cn(
                  isFull ? "fill-accent text-accent" : "fill-transparent text-border"
                )}
              />
              {isHalf && (
                <Star
                  size={15}
                  className="absolute inset-0 fill-accent text-accent [clip-path:inset(0_50%_0_0)]"
                />
              )}
            </span>
          );
        })}
      </span>
      {typeof count === "number" && (
        <span className="tabular text-xs font-medium text-muted-foreground">
          ({count})
        </span>
      )}
    </div>
  );
}
