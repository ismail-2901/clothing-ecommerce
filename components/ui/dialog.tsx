"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type SyntheticEvent
} from "react";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { captureReturnFocusTarget, ensureFocusTracker } from "@/lib/ui/focus-restore";
import { popModalDialog, pushModalDialog } from "@/lib/ui/modal-stack";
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
  const pointerDownOnBackdropRef = useRef(false);
  const titleId = useId();
  const descId = useId();

  useLockBody(open);

  const restoreFocus = useCallback(() => {
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (target && target.isConnected) {
      target.focus();
    }
  }, []);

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
        pushModalDialog(el);
      }
    } else {
      if (el.open) {
        el.close();
      }
      popModalDialog(el);
      restoreFocus();
    }
  }, [open, restoreFocus]);

  // Ensure modal registration and focus are cleanly restored if unmounted while open
  useEffect(() => {
    const el = dialogRef.current;
    return () => {
      if (el) {
        if (el.open) {
          el.close();
        }
        popModalDialog(el);
      }
      restoreFocus();
    };
  }, [restoreFocus]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onOpenChange(false);
  };

  const handleClose = () => {
    const el = dialogRef.current;
    if (el) {
      popModalDialog(el);
    }
    restoreFocus();
    if (open) {
      onOpenChange(false);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pointerDownOnBackdropRef.current = event.target === dialogRef.current;
  };

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const startedOnBackdrop = pointerDownOnBackdropRef.current;
    pointerDownOnBackdropRef.current = false;
    if (startedOnBackdrop && event.target === dialogRef.current) {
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
      onPointerDown={handlePointerDown}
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
              className="font-display text-[1.75rem] leading-tight text-foreground"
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

        <div className="flex-1 overflow-y-auto overscroll-y-contain px-6 py-5 text-sm text-foreground">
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
