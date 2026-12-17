export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "elaris-theme";

const VALID_PREFS = new Set<ThemePreference>(["light", "dark", "system"]);

export function parseThemePreference(raw: unknown): ThemePreference {
  if (typeof raw === "string" && VALID_PREFS.has(raw as ThemePreference)) {
    return raw as ThemePreference;
  }
  return "system";
}

export function resolveTheme(
  pref: ThemePreference,
  systemPrefersDark: boolean
): ResolvedTheme {
  if (pref === "light" || pref === "dark") {
    return pref;
  }
  return systemPrefersDark ? "dark" : "light";
}

// Inline IIFE executed before first paint in <head> (wired in Plan 2).
// References only `window` and `document` for testability and strict CSP hygiene.
export const themeInitScript = `(()=>{try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var raw=null;try{raw=window.localStorage.getItem(k);}catch(e){}var pref=raw==="light"||raw==="dark"||raw==="system"?raw:"system";var dark=false;try{dark=!!(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);}catch(e){}var t=pref==="system"?(dark?"dark":"light"):pref;document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

let mediaCleanup: (() => void) | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((fn) => fn());
}

export function subscribeThemePreference(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getStoredThemePreference(): ThemePreference {
  if (typeof window === "undefined") {
    return "system";
  }
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

function setDocumentTheme(resolved: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.add("theme-switching");
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  // Flush style computation so theme variables snap atomically without mid-transition contrast flash
  void root.offsetWidth;
  root.classList.remove("theme-switching");
}

export function applyTheme(pref: ThemePreference): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  const normalized = parseThemePreference(pref);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors (e.g. Safari private mode)
  }

  if (mediaCleanup) {
    mediaCleanup();
    mediaCleanup = null;
  }

  const mql =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

  setDocumentTheme(resolveTheme(normalized, mql?.matches ?? false));

  if (normalized === "system" && mql) {
    const onChange = (event: MediaQueryListEvent) => {
      setDocumentTheme(resolveTheme("system", event.matches));
    };
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onChange);
      mediaCleanup = () => mql.removeEventListener("change", onChange);
    } else if (typeof mql.addListener === "function") {
      mql.addListener(onChange);
      mediaCleanup = () => mql.removeListener(onChange);
    }
  }

  notifyListeners();
}
