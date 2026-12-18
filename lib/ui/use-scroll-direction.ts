"use client";

import { useSyncExternalStore } from "react";

export type ScrollDirectionState = {
  scrolled: boolean;
  direction: "up" | "down";
};

const SCROLL_THRESHOLD = 24;
const DIRECTION_DELTA = 6;
const SERVER_SNAPSHOT: ScrollDirectionState = { scrolled: false, direction: "up" };

let currentSnapshot: ScrollDirectionState = SERVER_SNAPSHOT;
let lastY = 0;
let rafId: number | null = null;
const listeners = new Set<() => void>();

function updateFromWindow(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);
  const nextScrolled = currentY > SCROLL_THRESHOLD;

  let nextDirection = currentSnapshot.direction;
  if (currentY <= SCROLL_THRESHOLD) {
    nextDirection = "up";
    lastY = currentY;
  } else if (Math.abs(currentY - lastY) >= DIRECTION_DELTA) {
    nextDirection = currentY > lastY ? "down" : "up";
    lastY = currentY;
  }

  if (
    nextScrolled !== currentSnapshot.scrolled ||
    nextDirection !== currentSnapshot.direction
  ) {
    currentSnapshot = { scrolled: nextScrolled, direction: nextDirection };
    return true;
  }
  return false;
}

function handleScroll() {
  if (rafId !== null || typeof window === "undefined") {
    return;
  }
  rafId = window.requestAnimationFrame(() => {
    rafId = null;
    if (updateFromWindow()) {
      listeners.forEach((listener) => listener());
    }
  });
}

function subscribe(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  if (listeners.size === 0) {
    lastY = Math.max(0, window.scrollY || window.pageYOffset || 0);
    updateFromWindow();
    window.addEventListener("scroll", handleScroll, { passive: true });
  }

  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };
}

function getSnapshot(): ScrollDirectionState {
  return currentSnapshot;
}

function getServerSnapshot(): ScrollDirectionState {
  return SERVER_SNAPSHOT;
}

export function useScrollDirection(): ScrollDirectionState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
