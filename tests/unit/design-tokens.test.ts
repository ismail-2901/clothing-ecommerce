import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/ui/contrast";

const css = readFileSync("app/globals.css", "utf8");

function block(selector: string): Record<string, string> {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const ruleRegex = /([^{}@;]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRegex.exec(cleaned)) !== null) {
    const selectors = match[1].split(",").map((s) => s.trim());
    if (selectors.includes(selector)) {
      const vars: Record<string, string> = {};
      const varRegex = /(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
      let varMatch: RegExpExecArray | null;
      while ((varMatch = varRegex.exec(match[2])) !== null) {
        vars[varMatch[1]] = varMatch[2];
      }
      return vars;
    }
  }
  return {};
}

describe("contrastRatio", () => {
  it("matches WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#1A1714", "#F6F2EC")).toBeCloseTo(16.0, 1);
  });
});

describe.each([":root", '[data-theme="dark"]'])("tokens %s", (sel) => {
  const t = block(sel);
  it.each([
    ["--foreground", "--background"],
    ["--foreground", "--surface"],
    ["--muted-foreground", "--background"],
    ["--muted-foreground", "--surface"],
    ["--accent", "--background"],
    ["--accent-foreground", "--accent"],
    ["--success", "--background"],
    ["--warning", "--background"],
    ["--danger", "--background"]
  ])("%s on %s >= 4.5", (fg, bg) => {
    expect(t[fg]).toBeDefined();
    expect(t[bg]).toBeDefined();
    expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it("--border-strong on --surface >= 3.0 (WCAG 1.4.11)", () => {
    expect(t["--border-strong"]).toBeDefined();
    expect(t["--surface"]).toBeDefined();
    expect(contrastRatio(t["--border-strong"], t["--surface"])).toBeGreaterThanOrEqual(3.0);
  });
});

it("never darkens via a bare prefers-color-scheme query", () => {
  expect(css).not.toMatch(/prefers-color-scheme:\s*dark/);
});

it("falls back to opaque glass for reduced transparency and more contrast", () => {
  expect(css).toMatch(/prefers-reduced-transparency:\s*reduce/);
  expect(css).toMatch(/prefers-contrast:\s*more/);
  expect(css).toMatch(/@supports not \(backdrop-filter/);
});
