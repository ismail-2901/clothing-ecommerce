import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
  description?: string;
};

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, id, className, disabled, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;

    return (
      <label
        htmlFor={inputId}
        className={cn(
          "flex min-h-[44px] w-full items-start gap-3 rounded-md px-2 py-2 cursor-pointer select-none",
          "transition-colors duration-[var(--dur-fast)] hover:bg-muted/50",
          disabled && "cursor-not-allowed opacity-50",
          className
        )}
      >
        <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            disabled={disabled}
            className="peer sr-only"
            {...props}
          />
          <span
            aria-hidden="true"
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-[6px] border border-border-strong bg-surface text-accent-foreground",
              "transition-colors duration-[var(--dur-fast)] ease-[var(--ease-spring)]",
              "peer-checked:border-accent peer-checked:bg-accent peer-checked:[&_svg]:opacity-100",
              "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
            )}
          >
            <Check size={14} strokeWidth={2.5} className="opacity-0 transition-opacity" />
          </span>
        </span>
        <span className="grid gap-0.5 text-left">
          <span className="text-sm font-medium text-foreground leading-snug">
            {label}
          </span>
          {description && (
            <span className="text-xs text-muted-foreground leading-relaxed">
              {description}
            </span>
          )}
        </span>
      </label>
    );
  }
);

Checkbox.displayName = "Checkbox";
