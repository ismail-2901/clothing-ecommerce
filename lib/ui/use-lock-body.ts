"use client";

import { useEffect } from "react";

let lockCount = 0;
let savedHtmlOverflow = "";
let savedHtmlPaddingRight = "";
let savedBodyOverflow = "";

export function useLockBody(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === "undefined" || typeof window === "undefined") {
      return;
    }

    const html = document.documentElement;
    const body = document.body;

    if (lockCount === 0) {
      savedHtmlOverflow = html.style.overflow;
      savedHtmlPaddingRight = html.style.paddingRight;
      savedBodyOverflow = body.style.overflow;

      const scrollbarWidth = window.innerWidth - html.clientWidth;
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        html.style.paddingRight = `${scrollbarWidth}px`;
      }
    }
    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        html.style.overflow = savedHtmlOverflow;
        html.style.paddingRight = savedHtmlPaddingRight;
        body.style.overflow = savedBodyOverflow;
      }
    };
  }, [locked]);
}
