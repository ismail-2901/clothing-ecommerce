"use client";

// Tracks the most recently clicked focusable control so WebKit/Safari
// (which does not focus <button> on pointer click) can still restore focus
// accurately when a modal dialog or sheet closes.
let lastClickedFocusable: HTMLElement | null = null;
let trackingAttached = false;

const FOCUSABLE_SELECTOR =
  'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function ensureFocusTracker(): void {
  if (trackingAttached || typeof document === "undefined") {
    return;
  }
  trackingAttached = true;

  const recordTarget = (event: Event) => {
    const target = event.target;
    if (target instanceof Element) {
      const focusable = target.closest<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusable) {
        lastClickedFocusable = focusable;
      }
    }
  };

  document.addEventListener("pointerdown", recordTarget, true);
  document.addEventListener("click", recordTarget, true);
}

export function captureReturnFocusTarget(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const active = document.activeElement;
  if (
    active instanceof HTMLElement &&
    active !== document.body &&
    active !== document.documentElement
  ) {
    return active;
  }
  return lastClickedFocusable && lastClickedFocusable.isConnected
    ? lastClickedFocusable
    : null;
}
