"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type SyntheticEvent,
  type TouchEvent
} from "react";
import { X } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { captureReturnFocusTarget, ensureFocusTracker } from "@/lib/ui/focus-restore";
import { popModalDialog, pushModalDialog } from "@/lib/ui/modal-stack";
import { useLockBody } from "@/lib/ui/use-lock-body";
import { cn } from "@/lib/utils/cn";

export type SheetSide = "auto" | "bottom" | "right" | "left";

export type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  side?: SheetSide;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

const MOBILE_MEDIA_QUERY = "(max-width: 767px)";

function subscribeIsMobile(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia(MOBILE_MEDIA_QUERY);
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", callback);
    return () => mql.removeEventListener("change", callback);
  }
  mql.addListener(callback);
  return () => mql.removeListener(callback);
}

function getIsMobileSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  side = "auto",
  children,
  footer,
  className
}: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const pointerDownOnBackdropRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);
  const dragOffsetRef = useRef(0);
  const [dragOffset, setDragOffset] = useState(0);

  const isMobile = useSyncExternalStore(
    subscribeIsMobile,
    getIsMobileSnapshot,
    () => false
  );
  const resolvedSide: Exclude<SheetSide, "auto"> =
    side === "auto" ? (isMobile ? "bottom" : "right") : side;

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

  const resetDrag = useCallback(() => {
    touchStartYRef.current = null;
    dragOffsetRef.current = 0;
    setDragOffset(0);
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
    resetDrag();
    onOpenChange(false);
  };

  const handleClose = () => {
    resetDrag();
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
      resetDrag();
      onOpenChange(false);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (resolvedSide !== "bottom") return;
    if (contentRef.current && contentRef.current.scrollTop > 0) return;
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
    dragOffsetRef.current = 0;
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    if (resolvedSide !== "bottom" || touchStartYRef.current === null) return;
    const currentY = event.touches[0]?.clientY ?? touchStartYRef.current;
    const nextOffset = Math.max(0, currentY - touchStartYRef.current);
    dragOffsetRef.current = nextOffset;
    setDragOffset(nextOffset);
  };

  const handleTouchEnd = () => {
    if (resolvedSide !== "bottom" || touchStartYRef.current === null) return;
    const finalOffset = dragOffsetRef.current;
    resetDrag();
    if (finalOffset > 80) {
      onOpenChange(false);
    }
  };

  const handleTouchCancel = () => {
    resetDrag();
  };

  const sideClasses: Record<Exclude<SheetSide, "auto">, string> = {
    bottom:
      "fixed inset-x-0 bottom-0 top-auto m-0 mt-auto w-full max-w-none max-h-[90dvh] rounded-t-xl rounded-b-none border-b-0",
    right:
      "fixed inset-y-0 right-0 left-auto m-0 ml-auto h-[100dvh] max-h-none w-[min(100vw,26rem)] max-w-none rounded-l-xl rounded-r-none border-r-0",
    left:
      "fixed inset-y-0 left-0 right-auto m-0 mr-auto h-[100dvh] max-h-none w-[min(100vw,26rem)] max-w-none rounded-r-xl rounded-l-none border-l-0"
  };

  const isDragging = resolvedSide === "bottom" && dragOffset > 0;

  return (
    <dialog
      ref={dialogRef}
      data-side={resolvedSide}
      data-dragging={isDragging ? "true" : undefined}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={handleCancel}
      onClose={handleClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      style={
        isDragging
          ? { transform: `translateY(${dragOffset}px)` }
          : undefined
      }
      className={cn(
        "elaris-sheet glass-strong overflow-hidden p-0 text-foreground",
        sideClasses[resolvedSide],
        className
      )}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        className={cn(
          "flex h-full max-h-[inherit] flex-col",
          resolvedSide === "bottom" && "pb-[env(safe-area-inset-bottom)]"
        )}
      >
        {resolvedSide === "bottom" && (
          <div className="flex justify-center pt-3 pb-1 touch-none" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-border-strong" />
          </div>
        )}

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

        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto overscroll-y-contain px-6 py-5 text-sm text-foreground"
        >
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
