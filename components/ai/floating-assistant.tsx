"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Send, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Spinner } from "@/components/ui/spinner";

type ProductCard = {
  id: string;
  name: string;
  slug: string;
  price: string;
  image: string;
  available: boolean;
};

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  products?: ProductCard[];
};

const SUGGESTIONS = [
  "Black outfit under 3000",
  "Best deal for a dress",
  "Formal trouser in charcoal",
  "Return policy"
];

export function FloatingAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const focusTimerRef = useRef<number | null>(null);
  const panelId = useId();
  const inputId = "assistant-message";

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  if (pathname.startsWith("/products/") || pathname.startsWith("/checkout")) {
    return null;
  }

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setMessage("");
    setHistory((prev) => [...prev, { role: "user", text: trimmed }]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed })
      });
      const data = (await res.json().catch(() => null)) as {
        text?: string;
        error?: string;
        products?: ProductCard[];
      } | null;
      const fallbackMsg = "I could not process that request. Please try again.";
      const replyText = !res.ok
        ? (data?.error ?? data?.text ?? fallbackMsg)
        : (data?.text ?? fallbackMsg);
      setHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: replyText,
          products: res.ok ? (data?.products ?? []) : []
        }
      ]);
    } catch {
      setHistory((prev) => [
        ...prev,
        { role: "assistant", text: "Something went wrong. Please try again." }
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(message);
  }

  function scheduleFocus(fn: () => void, delayMs: number) {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      fn();
    }, delayMs);
  }

  function openAssistant() {
    setOpen(true);
    scheduleFocus(() => inputRef.current?.focus(), 60);
  }

  function closeAssistant(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) {
      scheduleFocus(() => triggerRef.current?.focus(), 0);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      closeAssistant(true);
    }
  }

  return (
    <div
      onKeyDown={handleKeyDown}
      className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-40 flex flex-col items-end lg:right-6 lg:bottom-6"
    >
      {open && (
        <section
          id={panelId}
          aria-label="ELARIS AI shopping assistant"
          className="glass-strong mb-3 flex h-[min(480px,calc(100dvh-180px))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-[var(--radius-xl)] text-foreground lg:h-[min(580px,calc(100dvh-120px))]"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/80 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
              >
                <Sparkles size={15} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground leading-tight">
                  ELARIS AI
                </h2>
                <p className="text-xs text-foreground/80 leading-tight">
                  Catalog, sizing &amp; order help
                </p>
              </div>
            </div>
            <IconButton
              label="Close assistant"
              size="sm"
              variant="ghost"
              onClick={() => closeAssistant(true)}
            >
              <X size={18} aria-hidden="true" />
            </IconButton>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto overscroll-y-contain p-4">
            {history.length === 0 && (
              <div className="space-y-4">
                <p className="text-sm leading-relaxed text-foreground/85">
                  Ask for garments by color, budget, fit, or occasion. I can also help with
                  delivery timelines, returns, and order tracking.
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void send(suggestion)}
                      className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface px-3.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {history.map((msg, index) => (
              <div
                key={`${msg.role}-${index}`}
                className={msg.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={
                    msg.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-foreground px-4 py-2.5 text-sm text-background"
                      : "max-w-[95%] space-y-3"
                  }
                >
                  <p className="text-sm leading-relaxed whitespace-pre-line">{msg.text}</p>

                  {msg.products && msg.products.length > 0 && (
                    <div className="grid gap-2.5">
                      {msg.products.map((product) => (
                        <div
                          key={product.id}
                          className="overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface"
                        >
                          {product.image && (
                            <div className="relative aspect-[16/9] bg-muted">
                              <Image
                                src={product.image}
                                alt={product.name}
                                fill
                                className="object-cover object-top"
                                sizes="320px"
                              />
                            </div>
                          )}
                          <div className="space-y-2 p-3">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-foreground">
                                {product.name}
                              </p>
                              {!product.available && (
                                <Badge variant="danger">Sold out</Badge>
                              )}
                            </div>
                            <p className="tabular text-sm font-medium text-foreground">
                              {product.price}
                            </p>
                            <Button
                              asChild
                              variant="secondary"
                              size="md"
                              className="w-full"
                            >
                              <Link
                                href={`/products/${product.slug}`}
                                onClick={() => setOpen(false)}
                              >
                                View product
                              </Link>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start" role="status" aria-live="polite">
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground">
                  <Spinner size="sm" />
                  <span>Thinking…</span>
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-border/80 bg-surface/80 p-3"
          >
            <label htmlFor={inputId} className="sr-only">
              Ask ELARIS AI
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about styles, sizing, or orders…"
              className="h-11 min-w-0 flex-1 rounded-full border border-border-strong bg-surface px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading || !message.trim()}
              className="min-w-[44px] shrink-0 px-3.5"
            >
              <Send size={16} aria-hidden="true" />
              <span className="sr-only">Send message</span>
            </Button>
          </form>
        </section>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={open ? () => closeAssistant(false) : openAssistant}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="glass-strong group ml-auto flex min-h-[44px] min-w-[44px] items-center gap-2.5 rounded-full px-2.5 py-2 text-foreground transition-[transform,box-shadow,border-color] duration-[var(--dur-fast)] ease-[var(--ease-spring)] hover:border-border-strong active:scale-[0.98] sm:pr-4 cursor-pointer"
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
        >
          {open ? <X size={16} /> : <Sparkles size={15} />}
        </span>
        <span className="sr-only sm:hidden">
          {open ? "Close ELARIS AI" : "Ask ELARIS AI"}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-xs font-semibold leading-tight text-foreground">
            {open ? "Close ELARIS AI" : "Ask ELARIS AI"}
          </span>
          <span className="block text-[11px] leading-tight text-foreground/80">
            {open ? "Return to page" : "Style & order help"}
          </span>
        </span>
      </button>
    </div>
  );
}
