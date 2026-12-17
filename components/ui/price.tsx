import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";

export type PriceProps = {
  amountMinor: number;
  compareAtMinor?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses: Record<NonNullable<PriceProps["size"]>, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-xl"
};

export function Price({
  amountMinor,
  compareAtMinor,
  size = "md",
  className
}: PriceProps) {
  const isOnSale =
    typeof compareAtMinor === "number" && compareAtMinor > amountMinor;

  return (
    <span
      className={cn(
        "tabular inline-flex items-baseline gap-2",
        sizeClasses[size],
        className
      )}
    >
      <span
        className={cn(
          "font-semibold",
          isOnSale ? "text-accent" : "text-foreground"
        )}
      >
        {formatMoney(amountMinor)}
      </span>
      {isOnSale && (
        <>
          <span className="sr-only">Original price</span>
          <s className="text-[0.85em] font-normal text-muted-foreground">
            {formatMoney(compareAtMinor)}
          </s>
        </>
      )}
    </span>
  );
}
