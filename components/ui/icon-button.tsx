import { type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type IconButtonVariant = "ghost" | "glass" | "outline";
export type IconButtonSize = "sm" | "md";

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  size?: IconButtonSize;
  variant?: IconButtonVariant;
};

const variants: Record<IconButtonVariant, string> = {
  ghost: "border border-transparent bg-transparent text-foreground hover:bg-muted",
  glass: "glass text-foreground hover:bg-surface",
  outline: "border border-border bg-surface text-foreground hover:bg-muted"
};

const sizes: Record<IconButtonSize, string> = {
  sm: "h-[45px] w-[45px]",
  md: "h-12 w-12"
};

export function IconButton({
  label,
  size = "sm",
  variant = "ghost",
  type = "button",
  className,
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full cursor-pointer select-none",
        "transition-[background-color,color,border-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
        "active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
