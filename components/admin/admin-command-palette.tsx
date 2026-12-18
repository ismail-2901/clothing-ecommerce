"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import {
  ADMIN_COMMAND_EVENT,
  filterAdminCommands,
  resolveAdminSearchTarget
} from "@/lib/admin/nav";
import { cn } from "@/lib/utils/cn";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function AdminCommandPalette() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const commands = useMemo(() => filterAdminCommands(query), [query]);
  const searchTarget = useMemo(() => resolveAdminSearchTarget(query), [query]);

  const totalItems = commands.length + (searchTarget ? 1 : 0);

  const openPalette = useCallback(() => {
    const active = document.activeElement;
    restoreFocusRef.current = active instanceof HTMLElement ? active : null;
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  }, []);

  const closePalette = useCallback(() => {
    setOpen(false);
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    const prev = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (prev && prev.isConnected) {
      window.setTimeout(() => prev.focus(), 0);
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    function handleOpenEvent() {
      openPalette();
    }
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) {
          closePalette();
        } else {
          openPalette();
        }
        return;
      }
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (!open && !isEditableElement(event.target)) {
          event.preventDefault();
          openPalette();
        }
      }
    }

    window.addEventListener(ADMIN_COMMAND_EVENT, handleOpenEvent);
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener(ADMIN_COMMAND_EVENT, handleOpenEvent);
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [open, openPalette, closePalette]);

  function navigateTo(href: string) {
    closePalette();
    router.push(href);
  }

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (totalItems > 0) {
        setActiveIndex((prev) => (prev + 1) % totalItems);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (totalItems > 0) {
        setActiveIndex((prev) => (prev - 1 + totalItems) % totalItems);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (searchTarget && activeIndex === 0) {
        navigateTo(searchTarget);
        return;
      }
      const cmdIdx = searchTarget ? activeIndex - 1 : activeIndex;
      const target = commands[cmdIdx];
      if (target) {
        navigateTo(target.href);
      } else if (searchTarget) {
        navigateTo(searchTarget);
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Admin command palette"
      onCancel={(e) => {
        e.preventDefault();
        closePalette();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) closePalette();
      }}
      className="elaris-dialog glass-strong m-auto mt-[10vh] w-[calc(100vw-2rem)] max-w-xl overflow-hidden rounded-[var(--radius-xl)] p-0 text-foreground"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <Search size={18} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
          aria-label="Jump to page or search orders, customers, products"
          placeholder="Jump to page, or search ORD-..., @email, product..."
          className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        {query && (
          <IconButton
            label="Clear search"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
          >
            <X size={16} aria-hidden="true" />
          </IconButton>
        )}
        <IconButton label="Close command palette" variant="ghost" onClick={closePalette}>
          <span className="sr-only">Close</span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground">
            ESC
          </kbd>
        </IconButton>
      </div>

      <div className="max-h-[60dvh] overflow-y-auto p-2" role="listbox" aria-label="Commands">
        {searchTarget && (
          <button
            type="button"
            role="option"
            aria-selected={activeIndex === 0}
            onMouseEnter={() => setActiveIndex(0)}
            onClick={() => navigateTo(searchTarget)}
            className={cn(
              "mb-1 flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm transition-colors cursor-pointer",
              activeIndex === 0
                ? "bg-foreground text-background"
                : "text-foreground hover:bg-muted"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5 truncate">
              <Search size={15} aria-hidden="true" className="shrink-0" />
              <span className="truncate">
                Search for <strong>&ldquo;{query.trim()}&rdquo;</strong>
              </span>
            </span>
            <span
              className={cn(
                "shrink-0 inline-flex items-center gap-1 text-xs",
                activeIndex === 0 ? "text-background/80" : "text-muted-foreground"
              )}
            >
              <span className="hidden sm:inline">{searchTarget.split("?")[0]}</span>
              <CornerDownLeft size={13} aria-hidden="true" />
            </span>
          </button>
        )}

        {commands.length > 0 ? (
          <div className="space-y-0.5">
            {commands.map((cmd, idx) => {
              const Icon = cmd.icon;
              const optionIdx = searchTarget ? idx + 1 : idx;
              const selected = activeIndex === optionIdx;
              return (
                <button
                  key={cmd.href}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(optionIdx)}
                  onClick={() => navigateTo(cmd.href)}
                  className={cn(
                    "flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm transition-colors cursor-pointer",
                    selected
                      ? "bg-muted font-medium text-foreground"
                      : "text-foreground hover:bg-muted/60"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                    <span className="truncate">{cmd.label}</span>
                    <span className="hidden rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground sm:inline-flex">
                      {cmd.group}
                    </span>
                  </span>
                  <ArrowRight size={14} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                </button>
              );
            })}
          </div>
        ) : (
          !searchTarget && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No matching admin pages.
            </p>
          )
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
        <span>
          Tips: <strong className="text-foreground">ord</strong> / #1001 → Orders ·{" "}
          <strong className="text-foreground">@</strong> → Customers
        </span>
        <span className="hidden sm:inline">↑↓ Navigate · Enter Open · Esc Close</span>
      </div>
    </dialog>
  );
}
