"use client";

import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent
} from "react";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { captureReturnFocusTarget, ensureFocusTracker } from "@/lib/ui/focus-restore";
import { useLockBody } from "@/lib/ui/use-lock-body";
import { cn } from "@/lib/utils/cn";

export type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useLockBody(open);

  useEffect(() => {
    ensureFocusTracker();
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open) {
      if (!el.open) {
        returnFocusRef.current = captureReturnFocusTarget();
        el.showModal();
      }
    } else if (el.open) {
      el.close();
      const target = returnFocusRef.current;
      returnFocusRef.current = null;
      if (target && target.isConnected) {
        target.focus();
      }
    }
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onOpenChange(false);
  };

  const handleClose = () => {
    if (open) {
      onOpenChange(false);
    }
  };

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      onOpenChange(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleClick}
      className={cn(
        "elaris-dialog glass-strong m-auto w-[min(calc(100vw-2rem),28rem)] max-h-[88dvh] overflow-hidden rounded-xl p-0 text-foreground",
        className
      )}
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-border/80 px-6 py-4">
          <div className="space-y-1">
            <h2
              id={titleId}
              className="font-display text-2xl leading-tight text-foreground"
            >
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          <IconButton
            label="Close"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 text-sm text-foreground">
          {children}
        </div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}
