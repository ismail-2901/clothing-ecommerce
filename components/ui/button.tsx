import {
  cloneElement,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactElement
} from "react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "glass"
  | "danger"
  | "solid"
  | "gold";

export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

type SlottableElement = ReactElement<{ className?: string }>;

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-foreground hover:opacity-90 shadow-sm border border-transparent",
  secondary:
    "bg-foreground text-background hover:opacity-90 shadow-sm border border-transparent",
  outline:
    "border border-border bg-surface text-foreground hover:bg-muted",
  ghost:
    "border border-transparent bg-transparent text-foreground hover:bg-muted",
  glass:
    "glass text-foreground hover:bg-surface",
  danger:
    "bg-danger text-accent-foreground hover:opacity-90 shadow-sm border border-transparent",
  // Legacy aliases for backward compatibility with unmigrated pages
  solid:
    "bg-foreground text-background hover:opacity-90 shadow-sm border border-transparent",
  gold:
    "bg-accent text-accent-foreground hover:opacity-90 shadow-sm border border-transparent"
};

const sizes: Record<ButtonSize, string> = {
  sm: "relative h-9 px-4 text-sm before:absolute before:-inset-y-1 before:inset-x-0",
  md: "h-11 px-5 text-sm",
  lg: "h-[52px] px-7 text-base"
};

export function Button({
  asChild,
  className,
  variant = "solid",
  size = "md",
  loading = false,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  const buttonClassName = cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium cursor-pointer select-none",
    "transition-[background-color,color,border-color,opacity,transform] duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
    "active:scale-[0.98] disabled:pointer-events-none",
    loading ? "disabled:opacity-80" : "disabled:opacity-50",
    variants[variant],
    sizes[size],
    className
  );

  if (asChild && isValidElement(children)) {
    const child = children as SlottableElement;
    return cloneElement(child, {
      className: cn(buttonClassName, child.props.className)
    });
  }

  return (
    <button
      className={buttonClassName}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}
