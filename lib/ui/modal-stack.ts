"use client";

const openDialogs: HTMLDialogElement[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((fn) => fn());
}

export function pushModalDialog(el: HTMLDialogElement): void {
  const idx = openDialogs.indexOf(el);
  if (idx !== -1) {
    openDialogs.splice(idx, 1);
  }
  openDialogs.push(el);
  notify();
}

export function popModalDialog(el: HTMLDialogElement): void {
  const idx = openDialogs.indexOf(el);
  if (idx !== -1) {
    openDialogs.splice(idx, 1);
    notify();
  }
}

export function getTopModalDialog(): HTMLDialogElement | null {
  return openDialogs.length > 0 ? openDialogs[openDialogs.length - 1] : null;
}

export function subscribeTopModalDialog(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
