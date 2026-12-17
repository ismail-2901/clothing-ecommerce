# Elaris Plan 1 — Design System & Hosting Spike Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the Elaris design system (tokens, glass, fonts, theme engine, UI primitives, styleguide) without visually breaking the live site, and decide the free hosting target with measured evidence.

**Architecture:** Tokens are CSS variables in `app/globals.css` exposed to Tailwind 4 via `@theme inline`; dark values apply only under `[data-theme="dark"]` (never via a bare `prefers-color-scheme` media query), so nothing turns dark until Plan 2 wires the theme init script into the root layout. Primitives live in `components/ui/*`, are dependency-free (native `<dialog>`), and keep the existing `Button`/`Badge`/`Input`/`Select`/`Spinner` public APIs backward compatible so the 45 current import sites keep working. A dev-only `/styleguide` route is the Playwright + axe test surface for primitives.

**Tech Stack:** Next.js 16.3 App Router, React 19.2, Tailwind CSS 4.3, TypeScript strict, Vitest 4 (node env), Playwright 1.63, `@axe-core/playwright` (new dev dep), `@opennextjs/cloudflare` + `wrangler` (spike only, throwaway branch).

**Spec:** `docs/superpowers/specs/2026-12-17-elaris-redesign-design.md` (§1 Design System, §5 Quality Gates, §8 Launch risk)

**This is plan 1 of 5.** Plans 2 (Storefront), 3 (Admin), 4 (QA hardening), 5 (Launch) are written after this plan lands, using what it produces.

## Global Constraints

- Colors only via semantic tokens; no raw hex or Tailwind palette classes (`stone-*`, `amber-*`, `gray-*`, `white`, `black`) in any file this plan creates.
- Light tokens: ink `#1A1714`, bone `#F6F2EC`, paper `#FFFDF9`, sand `#E9E1D6`, stone `#6B6158`, clay `#A9481F`, moss `#3E6A4A`, ochre `#8C5B0E`, danger `#B3261E`.
- Dark tokens: bg `#100E0C`, surface `#1B1815`, muted `#26221E`, fg `#F6F2EC`, muted-fg `#A39A90`, accent `#E0784C`, on-accent `#100E0C`.
- Text contrast ≥ 4.5:1 for every text/background pair the system declares; clay/ochre small text never on sand.
- Fonts: Instrument Serif (display, 400, normal+italic, ≥ 28px only) and Onest (UI) via `next/font/google`; Inter and Playfair removed.
- Radii 10 / 14 / 20 / 28px; buttons and chips are pills; touch targets ≥ 44×44px; inputs ≥ 16px font.
- Motion 160–240ms, easing `cubic-bezier(.2,.8,.2,1)`; none under `prefers-reduced-motion: reduce`.
- Glass: blur 20px + `saturate(180%)`; opaque fallback when `backdrop-filter` unsupported or under `prefers-reduced-transparency: reduce` / `prefers-contrast: more`.
- No new runtime dependencies. Dev deps allowed: `@axe-core/playwright`. Spike deps stay on the spike branch.
- Existing business logic, API routes, Prisma schema untouched.
- Match file style: double quotes, semicolons, 2-space indent, named exports, `cn()` from `@/lib/utils/cn`.

## Review Focus

1. OS in dark mode before Plan 2 lands → site must stay fully light (no half-dark pages). Pinned in Task 2 (no `prefers-color-scheme` in CSS) and Task 3 (e2e with `colorScheme: "dark"` on `/`).
2. Corrupt or unavailable `localStorage` (value `"purple"`, Safari private mode throwing) → theme falls back to system, never throws. Pinned in Task 3 unit tests.
3. Existing callers passing old variants (`Button variant="solid" | "gold"`, `Badge variant="gold" | "default" | "muted"`) → still render with mapped new styles. Pinned in Task 4 (typecheck + styleguide alias row).
4. Quantity typed as `""`, `"abc"`, `-3`, `999` → clamps to `[min, max]`, never NaN. Pinned in Task 5 unit tests.
5. Modal on touch devices: Esc/backdrop closes, focus returns to the trigger, page behind does not scroll. Pinned in Task 6 e2e.

---

### Task 0: Baseline quality gates

**Files:**
- Create: `docs/superpowers/notes/2026-12-17-baseline.md`

- [ ] **Step 1: Run each gate and record the result**

Run, one at a time: `npm run typecheck`, `npm run lint`, `npm run test`, `npx next build`.
Record pass/fail, counts, and the first error of each failing gate in the notes file.
Expected: a factual baseline. Pre-existing failures are recorded, not fixed here (they become Plan 4 items) unless they block later tasks.

- [ ] **Step 2: Commit**

```bash
git add docs/superpowers/notes/2026-12-17-baseline.md
git commit -m "docs(notes): record pre-redesign quality baseline"
```

---

### Task 1: Hosting feasibility spike (throwaway)

**Files:**
- Create (on `main`): `docs/superpowers/notes/2026-12-17-hosting-spike.md`
- Everything else on branch `spike/cloudflare` only; never merged.

- [ ] **Step 1: Create the spike branch and install adapter**

```bash
git switch -c spike/cloudflare
npm i -D @opennextjs/cloudflare wrangler
```

Add minimal `wrangler.jsonc` (`main: ".open-next/worker.js"`, `compatibility_flags: ["nodejs_compat"]`, `assets.directory: ".open-next/assets"`) and `open-next.config.ts` (`defineCloudflareConfig()`), per the adapter README in `node_modules/@opennextjs/cloudflare`.

- [ ] **Step 2: Build and measure**

Run: `npx opennextjs-cloudflare build` then `npx wrangler deploy --dry-run --outdir .spike-out`
Record: total size and gzip size Wrangler prints; top 10 modules by size from `.open-next/server-functions/default/handler.mjs.meta.json`.

- [ ] **Step 3: Measure render cost locally**

Run `npx wrangler dev`, request `/`, `/shop`, one `/products/<slug>` 5× each; record response time of warm requests (proxy for CPU).

- [ ] **Step 4: Decide with this rule and write the note on `main`**

Cloudflare Workers free if gzip ≤ 3 MiB **and** no warm route > 50ms locally; otherwise Netlify free. Note contains numbers, decision, and the blocking factor if any.

```bash
git switch main
git add docs/superpowers/notes/2026-12-17-hosting-spike.md
git commit -m "docs(notes): hosting feasibility spike result"
```

---

### Task 2: Tokens, glass, fonts

**Files:**
- Create: `lib/ui/contrast.ts`
- Modify: `app/globals.css` (replace `:root` block and `@theme inline` block; keep the `.elaris-*` legacy classes until Plan 2 deletes them)
- Modify: `app/layout.tsx` (fonts, `themeColor`)
- Test: `tests/unit/design-tokens.test.ts`

**Interfaces:**
- Produces: `contrastRatio(fg: string, bg: string): number` (hex `#RRGGBB`, WCAG 2.x relative luminance).
- Produces CSS variables (light in `:root, [data-theme="light"]`; dark in `[data-theme="dark"]`): `--background --foreground --surface --muted --muted-foreground --border --accent --accent-foreground --success --warning --danger --ring` plus `--glass-bg --glass-border --glass-highlight --glass-shadow --glass-blur`, radii `--radius-sm:10px --radius-md:14px --radius-lg:20px --radius-xl:28px`, `--ease-spring`, `--dur-fast:160ms --dur-base:200ms --dur-slow:240ms`.
- Produces Tailwind tokens via `@theme inline`: `bg-background text-foreground bg-surface bg-muted text-muted-foreground border-border bg-accent text-accent-foreground text-success text-warning text-danger`, `font-display`, `font-sans`, `rounded-sm|md|lg|xl`.
- Produces utility classes: `.glass`, `.glass-strong`, `.glass-subtle`.
- Legacy bridge: keep `--accent-gold` → clay value, `--surface-strong` → ink, `--accent-gold-light` → sand, so unmigrated components still resolve.

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/design-tokens.test.ts
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/ui/contrast";

const css = readFileSync("app/globals.css", "utf8");
function block(selector: string): Record<string, string> { /* parse `--name: #hex;` pairs inside the first rule whose selector list includes `selector` */ }

describe("contrastRatio", () => {
  it("matches WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
    expect(contrastRatio("#1A1714", "#F6F2EC")).toBeCloseTo(16.0, 1);
  });
});

describe.each([":root", '[data-theme="dark"]'])("tokens %s", (sel) => {
  const t = block(sel);
  it.each([
    ["--foreground", "--background"], ["--foreground", "--surface"],
    ["--muted-foreground", "--background"], ["--muted-foreground", "--surface"],
    ["--accent", "--background"], ["--accent-foreground", "--accent"],
    ["--success", "--background"], ["--warning", "--background"], ["--danger", "--background"]
  ])("%s on %s ≥ 4.5", (fg, bg) => {
    expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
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
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run tests/unit/design-tokens.test.ts`
Expected: FAIL — cannot resolve `@/lib/ui/contrast`.

- [ ] **Step 3: Implement `contrastRatio` and rewrite the token blocks in `app/globals.css`**

Dark rule selector is exactly `[data-theme="dark"]`. `.glass`: `background: var(--glass-bg); border: 1px solid var(--glass-border); box-shadow: inset 0 1px 0 var(--glass-highlight), var(--glass-shadow); backdrop-filter: blur(var(--glass-blur)) saturate(180%)` (+ `-webkit-` prefix). Fallbacks set `background: var(--surface)` and `backdrop-filter: none`. Base: `body` uses `--font-sans`, `font-size:16px`; `:focus-visible` ring uses `--ring` (clay); `.tabular` → `font-variant-numeric: tabular-nums`; reduced-motion block kept.

- [ ] **Step 4: Swap fonts in `app/layout.tsx`**

`Onest({ subsets: ["latin"], display: "swap", variable: "--font-onest" })`, `Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap", variable: "--font-instrument" })`. `--font-sans: var(--font-onest), system-ui, sans-serif`; `--font-display: var(--font-instrument), Georgia, serif`; keep `--font-serif` as alias of display. Viewport `themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F6F2EC" }, { media: "(prefers-color-scheme: dark)", color: "#100E0C" }]`.

- [ ] **Step 5: Run tests and gates**

Run: `npx vitest run tests/unit/design-tokens.test.ts` → PASS. Then `npm run typecheck` and `npm run lint` → no new errors vs baseline.

- [ ] **Step 6: Commit**

```bash
git add app/globals.css app/layout.tsx lib/ui/contrast.ts tests/unit/design-tokens.test.ts
git commit -m "feat(design): warm token palette, liquid glass utilities, Onest + Instrument Serif"
```

---

### Task 3: Theme engine and toggle

**Files:**
- Create: `lib/ui/theme.ts`, `components/ui/theme-toggle.tsx`
- Test: `tests/unit/theme.test.ts`, `tests/e2e/theme-lock.spec.ts`

**Interfaces:**
- Produces: `type ThemePreference = "light" | "dark" | "system"`; `THEME_STORAGE_KEY = "elaris-theme"`; `parseThemePreference(raw: unknown): ThemePreference` (anything invalid → `"system"`); `resolveTheme(pref: ThemePreference, systemPrefersDark: boolean): "light" | "dark"`; `themeInitScript: string` (IIFE; reads storage inside `try/catch`, sets `document.documentElement.dataset.theme` and `style.colorScheme`); `applyTheme(pref: ThemePreference): void` (client; persists + applies + listens to `matchMedia` changes while `"system"`).
- Produces: `<ThemeToggle />` — client component; Segmented control of Light / Dark / Auto with `aria-label="Theme"`.
- Not wired into the root layout in this plan (Plan 2's last task does it).

- [ ] **Step 1: Write failing unit tests**

```ts
// tests/unit/theme.test.ts
import { describe, expect, it } from "vitest";
import { parseThemePreference, resolveTheme, themeInitScript } from "@/lib/ui/theme";

describe("parseThemePreference", () => {
  it.each([["light", "light"], ["dark", "dark"], ["system", "system"], ["purple", "system"], [null, "system"], [42, "system"]])(
    "%s → %s", (raw, out) => expect(parseThemePreference(raw)).toBe(out));
});
describe("resolveTheme", () => {
  it("system follows OS", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
  it("explicit wins", () => expect(resolveTheme("light", true)).toBe("light"));
});
describe("themeInitScript", () => {
  it("survives a throwing localStorage", () => {
    const doc = { documentElement: { dataset: {} as Record<string, string>, style: {} as Record<string, string> } };
    const win = { matchMedia: () => ({ matches: true }), get localStorage(): Storage { throw new Error("denied"); } };
    new Function("window", "document", "localStorage", themeInitScript)(win, doc, undefined);
    expect(doc.documentElement.dataset.theme).toBe("dark");
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/unit/theme.test.ts` → FAIL (module missing).

- [ ] **Step 3: Implement `lib/ui/theme.ts` and `components/ui/theme-toggle.tsx`**

`themeInitScript` must reference only `window` and `document` (so the unit test's injected globals work).

- [ ] **Step 4: Write the e2e lock test**

```ts
// tests/e2e/theme-lock.spec.ts
import { expect, test } from "@playwright/test";
test.use({ colorScheme: "dark" });
test("site stays light for dark-OS visitors until storefront migration", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(246, 242, 236)");
});
```

- [ ] **Step 5: Run unit + e2e**

Run: `npx vitest run tests/unit/theme.test.ts` → PASS. Build standalone (`npx next build`) then `npx playwright test tests/e2e/theme-lock.spec.ts --project=chromium` → PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/ui/theme.ts components/ui/theme-toggle.tsx tests/unit/theme.test.ts tests/e2e/theme-lock.spec.ts
git commit -m "feat(design): theme engine with no-flash init script and toggle"
```

---

### Task 4: Display primitives + styleguide + test matrix

**Files:**
- Modify: `components/ui/button.tsx`, `components/ui/badge.tsx`, `components/ui/spinner.tsx`
- Create: `components/ui/icon-button.tsx`, `chip.tsx`, `price.tsx`, `rating.tsx`, `skeleton.tsx`, `empty-state.tsx`, `breadcrumbs.tsx`, `segmented.tsx`, `tabs.tsx`, `inset-list.tsx`
- Create: `app/(dev)/styleguide/page.tsx`, `app/(dev)/layout.tsx`
- Modify: `playwright.config.ts`, `package.json` (dev dep `@axe-core/playwright`)
- Test: `tests/e2e/design-system.spec.ts`

**Interfaces:**
- `Button` props: `variant?: "primary" | "secondary" | "outline" | "ghost" | "glass" | "danger"` plus legacy aliases `"solid"` (= secondary) and `"gold"` (= primary); `size?: "sm" | "md" | "lg"` (heights 36 / 44 / 52px); `loading?: boolean` (shows Spinner, sets `aria-busy`, disables); `asChild?: boolean` kept. Default variant stays `"solid"` so current callers look like the new secondary (ink pill).
- `IconButton`: `{ label: string; size?: "sm" | "md"; variant?: "ghost" | "glass" | "outline" } & ButtonHTMLAttributes` → 44px min hit area, `aria-label={label}`.
- `Badge` variants: `"neutral" | "accent" | "success" | "warning" | "danger" | "outline"` + legacy `"default"`(=neutral solid ink), `"muted"`(=neutral), `"gold"`(=accent).
- `Chip`: `{ selected?: boolean; onClick?; children; disabled? }` → `<button aria-pressed>`.
- `Price`: `{ amountMinor: number; compareAtMinor?: number | null; size?: "sm" | "md" | "lg" }` → uses `formatMoney`; sale shows clay price + struck-through stone compare price + `<span class="sr-only">Original price</span>`.
- `Rating`: `{ value: number; count?: number }` → `role="img"` `aria-label="Rated {value} out of 5"`.
- `Skeleton`: `{ className? }`; `EmptyState`: `{ icon?: LucideIcon; title: string; description?: string; action?: ReactNode }`; `Breadcrumbs`: `{ items: { label: string; href?: string }[] }` with `aria-label="Breadcrumb"`, last item `aria-current="page"`.
- `Segmented<T extends string>`: `{ value: T; onChange(v: T): void; options: { value: T; label: string }[]; label: string }` → radiogroup semantics, arrow-key navigation.
- `Tabs`: `{ tabs: { id: string; label: string; content: ReactNode }[]; defaultId?: string }` → WAI-ARIA tabs pattern with arrow keys.
- `InsetList` + `InsetListItem`: `{ title?: string; children }` / `{ href?: string; icon?: LucideIcon; label: string; value?: string; onClick? }` → Telegram-style grouped rounded list with hairline separators and chevron for links.
- `/styleguide`: renders every primitive (including legacy-alias row with buttons labelled "Legacy solid" / "Legacy gold", a Tabs demo with tabs "Details" / "Care" / "Delivery", and a `<ThemeToggle />` that calls `applyTheme`). Layout calls `notFound()` when `process.env.NODE_ENV === "production" && process.env.ENABLE_STYLEGUIDE !== "1"`; metadata `robots: { index: false }`.
- Playwright projects (replace existing two): `desktop-chromium` (1440×900), `desktop-firefox` (1440×900), `tablet-webkit` (iPad Mini), `mobile-webkit` (iPhone 13), `mobile-360` (Chromium, 360×780, `isMobile`, `hasTouch`). `webServer` env adds `ENABLE_STYLEGUIDE: "1"`.

- [ ] **Step 1: Install dev dependencies and browsers**

```bash
npm i -D @axe-core/playwright
npx playwright install chromium firefox webkit
```

- [ ] **Step 2: Write the failing e2e test**

```ts
// tests/e2e/design-system.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("styleguide", () => {
  test.beforeEach(async ({ page }) => { await page.goto("/styleguide"); });

  for (const theme of ["light", "dark"] as const) {
    test(`no serious a11y violations (${theme})`, async ({ page }) => {
      await page.getByRole("radiogroup", { name: "Theme" }).getByRole("radio", { name: theme === "light" ? "Light" : "Dark" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const r = await new AxeBuilder({ page }).analyze();
      expect(r.violations.filter(v => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    });
  }

  test("touch targets ≥ 44px", async ({ page }) => {
    for (const el of await page.locator("[data-testid=touch-target]").all()) {
      const b = await el.boundingBox();
      expect(b!.height).toBeGreaterThanOrEqual(44);
      expect(b!.width).toBeGreaterThanOrEqual(44);
    }
  });

  test("legacy variants render", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Legacy solid" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Legacy gold" })).toBeVisible();
  });

  test("segmented and tabs are keyboard operable", async ({ page }) => {
    const tab = page.getByRole("tab", { name: "Details" });
    await tab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Care" })).toHaveAttribute("aria-selected", "true");
  });

  test("no horizontal overflow", async ({ page }) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
```

- [ ] **Step 3: Run to verify failure**

Run: `npx next build; npx playwright test tests/e2e/design-system.spec.ts --project=desktop-chromium`
Expected: FAIL — `/styleguide` 404.

- [ ] **Step 4: Implement primitives, styleguide route, Playwright projects**

Mark every IconButton/Chip/Button on the styleguide with `data-testid="touch-target"`.

- [ ] **Step 5: Run full matrix + gates**

Run: `npx next build; npx playwright test tests/e2e/design-system.spec.ts` (all 5 projects) → PASS. `npm run typecheck`, `npm run lint` → no new errors vs baseline. Open `/styleguide` screenshots at 360 and 1440 in both themes and inspect visually; record any visual defect and fix before commit.

- [ ] **Step 6: Commit**

```bash
git add components/ui "app/(dev)" playwright.config.ts package.json package-lock.json tests/e2e/design-system.spec.ts
git commit -m "feat(design): display primitives, dev styleguide, cross-device test matrix"
```

---

### Task 5: Form primitives

**Files:**
- Modify: `components/ui/input.tsx`, `components/ui/select.tsx`, `components/ui/textarea.tsx`
- Create: `components/ui/checkbox.tsx`, `radio.tsx`, `switch.tsx`, `qty-stepper.tsx`, `lib/ui/qty.ts`
- Modify: `app/(dev)/styleguide/page.tsx` (form section)
- Test: `tests/unit/qty.test.ts`, extend `tests/e2e/design-system.spec.ts`

**Interfaces:**
- `Input`/`Textarea`/`Select`: existing props kept (`label`, `error`, `hint`, `options` for Select); auto-generate `id` via `useId()` when absent; `aria-invalid` + `aria-describedby` wired to error/hint; 48px height, 16px font, radius 14px; Select gets a chevron icon.
- `Checkbox` / `Radio`: `{ label: ReactNode; description?: string } & InputHTMLAttributes` — native input, custom visual, whole row clickable.
- `Switch`: `{ checked: boolean; onCheckedChange(v: boolean): void; label: string; disabled? }` → `role="switch"` `aria-checked`.
- `clampQty(raw: unknown, min: number, max: number): number` in `lib/ui/qty.ts`.
- `QtyStepper`: `{ value: number; min?: number (1); max: number; onChange(n: number): void; label?: string ("Quantity") }` → − / input / +; buttons disabled at bounds; input commits `clampQty` on blur/Enter.

- [ ] **Step 1: Write failing unit test**

```ts
// tests/unit/qty.test.ts
import { expect, it } from "vitest";
import { clampQty } from "@/lib/ui/qty";
it.each([["", 1], ["abc", 1], [-3, 1], [0, 1], [3, 3], ["4", 4], [999, 10], [2.7, 2], [NaN, 1], [Infinity, 10]])(
  "clampQty(%s) → %s", (raw, out) => expect(clampQty(raw, 1, 10)).toBe(out));
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/unit/qty.test.ts` → FAIL.

- [ ] **Step 3: Implement `clampQty` and the form primitives**

- [ ] **Step 4: Add e2e assertions**

In `design-system.spec.ts`: typing `"abc"` into the styleguide QtyStepper (max 5) then blurring shows `1`; typing `99` shows `5`; `+` is disabled at 5; an Input with `error` has `aria-invalid="true"` and its error text is reachable via `aria-describedby`; Switch toggles `aria-checked` on Space.

- [ ] **Step 5: Run** — `npx vitest run tests/unit/qty.test.ts` → PASS; `npx next build; npx playwright test tests/e2e/design-system.spec.ts` → PASS on all projects; typecheck + lint clean vs baseline.

- [ ] **Step 6: Commit**

```bash
git add components/ui lib/ui/qty.ts "app/(dev)" tests/unit/qty.test.ts tests/e2e/design-system.spec.ts
git commit -m "feat(design): accessible form primitives and quantity stepper"
```

---

### Task 6: Overlay primitives (Dialog, Sheet, Toast)

**Files:**
- Create: `components/ui/dialog.tsx`, `components/ui/sheet.tsx`, `components/ui/toast.tsx`, `lib/ui/use-lock-body.ts`
- Modify: `app/(dev)/styleguide/page.tsx` (overlay section), `app/(dev)/layout.tsx` (wrap in `ToastProvider`)
- Test: extend `tests/e2e/design-system.spec.ts`

**Interfaces:**
- `useLockBody(locked: boolean): void` — sets `overflow:hidden` + compensates scrollbar width on `<html>`, restores previous values on unlock/unmount; reference-counted so nested overlays don't unlock early.
- `Dialog`: `{ open: boolean; onOpenChange(open: boolean): void; title: string; description?: string; children; footer?: ReactNode }` — native `<dialog>` with `showModal()`; closes on Esc (`cancel` event), backdrop click, and close IconButton (`label="Close"`); restores focus to the previously focused element; `aria-labelledby`/`aria-describedby`; glass-strong panel; enter/exit 200ms (none with reduced motion).
- `Sheet`: same props as Dialog + `side?: "auto" | "bottom" | "right" | "left"` (`auto` = bottom below 768px, right otherwise); bottom sheet has a drag handle, max-height 90dvh, `padding-bottom: env(safe-area-inset-bottom)`; swipe-down > 80px closes on touch.
- `ToastProvider` + `useToast(): { toast(t: { title: string; description?: string; tone?: "neutral" | "success" | "danger"; durationMs?: number }): void }` — glass toasts, bottom-center on mobile (above future tab bar: `bottom: calc(env(safe-area-inset-bottom) + 88px)`), top-right ≥ 768px; container `role="region" aria-label="Notifications"`, each toast `role="status"` (`role="alert"` for danger); auto-dismiss 4000ms default, paused on hover/focus; max 3 visible.

- [ ] **Step 1: Write failing e2e tests**

```ts
// appended to tests/e2e/design-system.spec.ts
test("dialog traps focus, closes on Esc and backdrop, restores focus, locks scroll", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Open dialog" });
  await trigger.click();
  const dlg = page.getByRole("dialog", { name: "Confirm size" });
  await expect(dlg).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe("hidden");
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.mouse.click(5, 5); // backdrop
  await expect(dlg).toBeHidden();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe("hidden");
});

test("sheet uses bottom placement on small screens and right on wide", async ({ page, viewport }) => {
  await page.getByRole("button", { name: "Open sheet" }).click();
  const panel = page.getByRole("dialog", { name: "Filters" });
  await expect(panel).toHaveAttribute("data-side", viewport!.width < 768 ? "bottom" : "right");
});

test("toast announces and auto-dismisses", async ({ page }) => {
  await page.getByRole("button", { name: "Show toast" }).click();
  const toast = page.getByRole("status").filter({ hasText: "Added to bag" });
  await expect(toast).toBeVisible();
  await expect(toast).toBeHidden({ timeout: 6000 });
});

test("glass falls back to opaque under more contrast", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  const bf = await page.locator("[data-testid=glass-sample]").evaluate(el => getComputedStyle(el).backdropFilter);
  expect(bf === "none" || bf === "").toBe(true);
});
```

- [ ] **Step 2: Run to verify failure** — `npx next build; npx playwright test tests/e2e/design-system.spec.ts --project=desktop-chromium` → the four new tests FAIL.

- [ ] **Step 3: Implement `useLockBody`, `Dialog`, `Sheet`, `ToastProvider`/`useToast`, styleguide overlay section**

Styleguide fixtures the tests rely on: button "Open dialog" → Dialog titled "Confirm size"; button "Open sheet" → Sheet titled "Filters"; button "Show toast" → toast titled "Added to bag"; one `.glass` element with `data-testid="glass-sample"`.

- [ ] **Step 4: Run full matrix + gates**

`npx next build; npx playwright test tests/e2e/design-system.spec.ts tests/e2e/theme-lock.spec.ts` → PASS on all 5 projects. `npm run typecheck`, `npm run lint`, `npm run test` → no regressions vs baseline. Visual check of dialog/sheet/toast screenshots at 360 / 390 / 768 / 1440 in light and dark.

- [ ] **Step 5: Commit**

```bash
git add components/ui lib/ui/use-lock-body.ts "app/(dev)" tests/e2e/design-system.spec.ts
git commit -m "feat(design): native dialog, adaptive sheet, glass toasts"
```

---

### Task 7: Phase gate

- [ ] **Step 1: Full gates** — `npm run typecheck`, `npm run lint`, `npm run test`, `npx next build`, `npx playwright test` (all specs, all projects). Compare against Task 0 baseline: no new failures.
- [ ] **Step 2: Live-site regression check** — screenshots of `/`, `/shop`, one PDP, `/cart`, `/checkout`, `/admin` (login screen) at 390 and 1440, OS light and dark; confirm pages are fully light, legible, nothing broken by the token/font change. Fix anything broken through the legacy bridge in `globals.css` only.
- [ ] **Step 3: Update notes** — append gate results to `docs/superpowers/notes/2026-12-17-baseline.md` under "After Plan 1"; commit `docs(notes): plan 1 phase gate results`.
