"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ToastTone = "neutral" | "success" | "danger";

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
};

type ToastItem = ToastInput & {
  id: string;
  tone: ToastTone;
  durationMs: number;
};

type ToastContextValue = {
  toast: (input: ToastInput) => void;
};

const MAX_VISIBLE_TOASTS = 3;
const DEFAULT_DURATION_MS = 4000;

const ToastContext = createContext<ToastContextValue | null>(null);

function ToastCard({
  item,
  onDismiss
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const remainingRef = useRef(item.durationMs);
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    if (remainingRef.current <= 0) {
      onDismiss(item.id);
      return;
    }
    clearTimer();
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onDismiss(item.id);
    }, remainingRef.current);
  }, [clearTimer, item.id, onDismiss]);

  const pauseTimer = useCallback(() => {
    if (startedAtRef.current !== null) {
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startedAtRef.current)
      );
      startedAtRef.current = null;
    }
    clearTimer();
  }, [clearTimer]);

  useEffect(() => {
    startTimer();
    return clearTimer;
  }, [startTimer, clearTimer]);

  const Icon =
    item.tone === "success"
      ? CheckCircle2
      : item.tone === "danger"
        ? AlertCircle
        : Info;

  const iconToneClass =
    item.tone === "success"
      ? "text-success"
      : item.tone === "danger"
        ? "text-danger"
        : "text-foreground";

  return (
    <div
      role={item.tone === "danger" ? "alert" : "status"}
      aria-live={item.tone === "danger" ? "assertive" : "polite"}
      onMouseEnter={pauseTimer}
      onMouseLeave={startTimer}
      onFocus={pauseTimer}
      onBlur={startTimer}
      className={cn(
        "elaris-toast pointer-events-auto glass-strong flex w-full max-w-[360px] items-start gap-3 rounded-lg px-4 py-3 text-foreground"
      )}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className={cn("mt-0.5 shrink-0", iconToneClass)}
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-semibold text-foreground leading-snug">
          {item.title}
        </p>
        {item.description && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            {item.description}
          </p>
        )}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(item.id)}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground cursor-pointer transition-colors hover:bg-muted hover:text-foreground"
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    counterRef.current += 1;
    const next: ToastItem = {
      id: `toast-${counterRef.current}-${Date.now()}`,
      title: input.title,
      description: input.description,
      tone: input.tone ?? "neutral",
      durationMs: input.durationMs ?? DEFAULT_DURATION_MS
    };
    setItems((prev) => [...prev.slice(-(MAX_VISIBLE_TOASTS - 1)), next]);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-50 flex flex-col items-center gap-2 md:inset-x-auto md:bottom-auto md:top-5 md:right-5 md:w-[360px] md:items-end"
      >
        {items.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
