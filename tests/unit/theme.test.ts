import { describe, expect, it } from "vitest";
import {
  THEME_STORAGE_KEY,
  parseThemePreference,
  resolveTheme,
  themeInitScript
} from "@/lib/ui/theme";

describe("parseThemePreference", () => {
  it.each([
    ["light", "light"],
    ["dark", "dark"],
    ["system", "system"],
    ["purple", "system"],
    [null, "system"],
    [42, "system"]
  ])("%s -> %s", (raw, out) => {
    expect(parseThemePreference(raw)).toBe(out);
  });
});

describe("resolveTheme", () => {
  it("system follows OS", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
  it("explicit wins", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("themeInitScript", () => {
  it("survives a throwing localStorage", () => {
    const doc = {
      documentElement: {
        dataset: {} as Record<string, string>,
        style: {} as Record<string, string>
      }
    };
    const win = {
      matchMedia: () => ({ matches: true }),
      get localStorage(): Storage {
        throw new Error("denied");
      }
    };
    new Function("window", "document", "localStorage", themeInitScript)(win, doc, undefined);
    expect(doc.documentElement.dataset.theme).toBe("dark");
    expect(doc.documentElement.style.colorScheme).toBe("dark");
  });

  it("falls back to system when stored value is corrupt", () => {
    const doc = {
      documentElement: {
        dataset: {} as Record<string, string>,
        style: {} as Record<string, string>
      }
    };
    const store = new Map<string, string>([[THEME_STORAGE_KEY, "purple"]]);
    const win = {
      matchMedia: () => ({ matches: false }),
      localStorage: { getItem: (k: string) => store.get(k) ?? null }
    };
    new Function("window", "document", "localStorage", themeInitScript)(win, doc, undefined);
    expect(doc.documentElement.dataset.theme).toBe("light");
  });

  it("honors explicit stored preference over OS scheme", () => {
    const doc = {
      documentElement: {
        dataset: {} as Record<string, string>,
        style: {} as Record<string, string>
      }
    };
    const store = new Map<string, string>([[THEME_STORAGE_KEY, "light"]]);
    const win = {
      matchMedia: () => ({ matches: true }),
      localStorage: { getItem: (k: string) => store.get(k) ?? null }
    };
    new Function("window", "document", "localStorage", themeInitScript)(win, doc, undefined);
    expect(doc.documentElement.dataset.theme).toBe("light");
    expect(doc.documentElement.style.colorScheme).toBe("light");
  });
});
