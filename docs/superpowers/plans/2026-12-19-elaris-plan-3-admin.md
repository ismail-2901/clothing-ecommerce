# Elaris Plan 3 — Admin Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the entire Elaris Admin console (`/admin/**`) into a Telegram-Desktop-inspired liquid-glass operations workspace using Plan 1's semantic tokens and UI primitives, splitting every oversized monolith under ~400 lines, supporting full Light/Dark/Auto theme switching (removing the Plan 2 light pin), and enforcing strict accessibility and mobile responsiveness.

**Architecture:** All Admin pages and components consume Plan 1's `components/ui/*` primitives (`Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Chip`, `Segmented`, `Tabs`, `Sheet`, `Dialog`, `ToastProvider`, `Badge`, `EmptyState`, `Breadcrumbs`, `InsetList`, `ThemeToggle`, `Spinner`) and semantic tokens only (zero raw hex or Tailwind palette classes). Every existing API route, RBAC guard (`middleware.ts` Layer 1 + `AdminLayout` / `requireAdminSession()` Layer 2), Prisma schema, CSV export, and `features/orders/state-machine.ts` stays authoritative. Side-sheet editors (`Sheet`) replace inline/modal sprawl so admins retain table context; tables degrade to responsive card layouts below `md`.

**Tech Stack:** Next.js 16.3 App Router, React 19, Tailwind CSS 4, TypeScript strict, Plan 1 `components/ui/*` + `lib/ui/*`, Vitest 4, Playwright 1.63 (5-device matrix) + `@axe-core/playwright`.

**Spec:** `docs/superpowers/specs/2026-12-17-elaris-redesign-design.md` (§1, §3, §4, §5)

**This is plan 3 of 5.** Built directly on Plan 2 (merged to `main` at `d578614`).

## Global Constraints

- Colors via semantic tokens only (`bg-background`, `bg-surface`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `text-accent`, `text-success`, `text-warning`, `text-danger`, `border-border`, `border-border-strong`, `.glass`, `.glass-strong`, `.glass-subtle`); zero raw hex or Tailwind palette classes (`stone-*`, `zinc-*`, `slate-*`, `gray-*`, `neutral-*`, `amber-*`, `red-*`, `green-*`, `blue-*`, `emerald-*`, `rose-*`, `yellow-*`, `white`, `black`) in any file under `app/(admin)` or `components/admin`.
- Liquid glass on chrome only: collapsible sidebar, top header bar, command palette, side sheets, dialogs, bulk action bars, sticky table headers/toolbars, toasts. Data tables, charts, forms, and print invoices remain on solid `bg-surface` / `bg-background`.
- Instrument Serif (`font-display`) strictly for page headings ≥ 28px with `font-normal`; Onest (`font-sans`) for all UI, KPIs, tables, and body; `.tabular` for every currency figure, SKU count, timestamp, and order number; inputs ≥ 16px (`text-base`).
- Touch targets ≥ 44×44px; zero horizontal overflow at `360 / 390 / 768 / 1024 / 1440px` across all 5 Playwright projects.
- Zero new runtime dependencies; keep Prisma schema, `/api/admin/*` contracts, and Layer 1 + Layer 2 auth/RBAC untouched.
- Split target: every new or rewritten admin file stays strictly `< 400` lines (target `< 350` lines).
- Zero ESLint errors or warnings (eliminate the 4 pre-existing `react-hooks/set-state-in-effect` warnings in `app/(admin)/admin/admins/page.tsx`, `app/(admin)/admin/settings/page.tsx`, and `components/admin/admin-sidebar.tsx`).
- Every write/mutation surfaces honest toast feedback (`useToast()`) and guards `res.json().catch(() => null)` against non-JSON errors.

## Review Focus

1. Unauthenticated / non-admin probes hitting `/admin` or `/api/admin/*` → Layer 1 redirects/401s and Layer 2 renders `AdminLockScreen` cleanly in both Light and Dark themes without leaking admin data or theme bleed. Pinned in Task 1 & Task 9 e2e.
2. `AdminCommandPalette` (`⌘K` / `Ctrl+K`) triggered inside an `<input>`/`<textarea>`/`<select>` or navigating directly to orders/products/customers → plain shortcuts ignored in editable fields; `⌘K` opens palette with quick route jumps and prefix search (`ORD-`, `@`, SKU/title), `Escape` closes and restores focus. Pinned in Task 1 unit + e2e.
3. Invalid order status transitions → `AdminOrderStatusUpdater` imports `getAllowedOrderTransitions` directly from `features/orders/state-machine.ts` (zero duplicated map); terminal states (`CANCELLED`, `REFUNDED`) render disabled/empty transition controls with clear explanation. Pinned in Task 2 unit + e2e.
4. Bulk inventory / bulk order / bulk product mutations with partial failures or invalid quantities (negative, NaN, oversized) → client validates cleanly and surfaces per-SKU/per-order results inside a native `<dialog>`/`Sheet` with honest error counts. Pinned in Task 3 & Task 4 e2e.
5. Activating live Dark Mode on `/admin` (removing `data-theme="light"` pin from `AdminLayout` and `AdminMobileNav` portal) → printable invoices (`/admin/orders/[id]/print`) stay ink-on-paper crisp (`print:` styles) while interactive admin pages pass full-page axe (`0` serious/critical) in BOTH Light and Dark modes, and `--admin-*` legacy tokens are deleted from `app/globals.css`. Pinned in Task 9 e2e.

---

### Task 1: Admin Shell, Glass Sidebar, Command Palette & Shared Data Primitives

**Files:**
- Create: `lib/admin/nav.ts` (typed nav groups + command palette route/search matcher)
- Create: `components/admin/admin-command-palette.tsx` (native `<dialog>` `.glass-strong` `⌘K` palette with route jumps + smart `ORD-`/email/product routing)
- Create: `components/admin/admin-data-table.tsx` (reusable sticky-header table + responsive mobile card wrapper + empty state + bulk bar)
- Create: `components/admin/admin-page-header.tsx` (editorial `font-display` H1 `>= 28px`, breadcrumbs, right action slot)
- Create: `components/admin/admin-kpi-card.tsx` (semantic KPI card with `.tabular` figures, delta chip, optional link)
- Modify: `components/admin/admin-shell.tsx`, `components/admin/admin-sidebar.tsx`, `components/admin/admin-header-search.tsx`, `components/admin/admin-notification-bell.tsx`, `components/admin/admin-lock-screen.tsx`, `components/admin/admin-logout-button.tsx`, `components/admin/admin-search-input.tsx`, `components/admin/admin-category-filter.tsx`
- Modify: `app/(admin)/admin/layout.tsx` (wrap `AdminShell` in `<ToastProvider>`, keep `data-theme="light"` pin temporarily until Task 9 flips live dark mode)
- Test: `tests/unit/admin-nav.test.ts`, `tests/e2e/admin-shell.spec.ts`

**Interfaces:**
- Produces: `resolveAdminSearchTarget(raw: string): string` (pure helper: `ORD-*` / numeric → `/admin/orders?q=...`, `cust*` / email `@` → `/admin/customers?q=...`, else `/admin/products?q=...`), `ADMIN_NAV_GROUPS`, `filterAdminCommands(query: string)`.
- Produces: `<AdminPageHeader title eyebrow? description? breadcrumbs? actions? />`, `<AdminKpiCard label value delta? tone? href? icon? />`, `<AdminCommandPalette />`, `<AdminDataTable ... />`.
- Eliminates `react-hooks/set-state-in-effect` warning in `components/admin/admin-sidebar.tsx`.

- [ ] **Step 1: Write `tests/unit/admin-nav.test.ts` testing `resolveAdminSearchTarget` and `filterAdminCommands`**
- [ ] **Step 2: Run Vitest to confirm failure**
- [ ] **Step 3: Implement `lib/admin/nav.ts`, shared primitives, and rewrite shell/sidebar/header/search/bell/lock-screen/logout using semantic tokens + glass chrome**
- [ ] **Step 4: Write `tests/e2e/admin-shell.spec.ts` (unauthenticated lock screen, sidebar collapse persistence, mobile drawer portal, `⌘K` palette, axe + 0 overflow across 5 projects)**
- [ ] **Step 5: Verify (`typecheck`, `lint`, `vitest`, `next build`, `admin-shell.spec.ts`) & commit**

---

### Task 2: Orders List, Order Detail, State Machine & Print Documents

**Files:**
- Modify: `features/orders/state-machine.ts` (export `getAllowedOrderTransitions(status: OrderStatus): OrderStatus[]` and `ORDER_STATUS_LABELS`)
- Create: `components/admin/orders/orders-table.tsx`, `components/admin/orders/orders-bulk-bar.tsx`, `components/admin/orders/order-status-badge.tsx`, `components/admin/orders/order-detail-cards.tsx`, `components/admin/orders/order-document-invoice.tsx`, `components/admin/orders/order-document-label.tsx`
- Modify: `components/admin/admin-orders-manager.tsx`, `components/admin/admin-order-status-updater.tsx`, `components/admin/admin-order-detail-actions.tsx`, `components/admin/admin-order-documents.tsx`
- Modify: `app/(admin)/admin/orders/page.tsx`, `app/(admin)/admin/orders/[id]/page.tsx`, `app/(admin)/admin/orders/[id]/print/page.tsx`
- Test: `tests/unit/order-state.test.ts` (extend for `getAllowedOrderTransitions`), `tests/e2e/admin-orders.spec.ts`

**Interfaces:**
- Consumes: `getAllowedOrderTransitions` from `features/orders/state-machine.ts` (zero duplicate transition maps).
- Splits `admin-orders-manager.tsx` (754L), `admin-order-documents.tsx` (643L), and `orders/[id]/page.tsx` (655L) so every file is `< 350` lines.
- Preserves CSV export, bulk status update, printable invoice & shipping label (white paper `print:` styling), and order timeline + notes.

- [ ] **Step 1: Extend `tests/unit/order-state.test.ts` and implement `getAllowedOrderTransitions`**
- [ ] **Step 2: Split & rewrite orders table, bulk action bar, status updater (native `Dialog` confirmation), order detail page, and print documents with semantic tokens**
- [ ] **Step 3: Write `tests/e2e/admin-orders.spec.ts` (list filters/URL sync, mobile card layout, state transition enforcement, print route)**
- [ ] **Step 4: Verify (`typecheck`, `lint`, `vitest`, `next build`, `admin-orders.spec.ts`) & commit**

---

### Task 3: Products List & Tabbed Product Editor

**Files:**
- Create: `components/admin/products/products-table.tsx`, `components/admin/products/products-bulk-bar.tsx`, `components/admin/products/product-editor-basics.tsx`, `components/admin/products/product-editor-media.tsx`, `components/admin/products/product-editor-variants.tsx`, `components/admin/products/product-editor-seo.tsx`
- Modify: `components/admin/admin-products-manager.tsx`, `components/admin/admin-product-form.tsx`, `components/admin/delete-product-button.tsx`
- Modify: `app/(admin)/admin/products/page.tsx`, `app/(admin)/admin/products/new/page.tsx`, `app/(admin)/admin/products/[id]/edit/page.tsx`
- Test: `tests/e2e/admin-products.spec.ts`

**Interfaces:**
- Splits `admin-products-manager.tsx` (850L) and `admin-product-form.tsx` (799L) into focused `< 350`-line modules.
- Tabbed editor using Plan 1 `Tabs`: **Basics / Media / Variants & Stock / SEO**; sticky glass Save bar; keeps Cloudinary upload `/api/admin/upload`, bulk publish/draft/archive, CSV export, and delete confirmation `Dialog`.

- [ ] **Step 1: Split & rewrite products list + bulk bar + responsive mobile cards**
- [ ] **Step 2: Split & rewrite tabbed product editor (`Basics`, `Media`, `Variants & Stock`, `SEO`) + `DeleteProductButton` (`Dialog`)**
- [ ] **Step 3: Write `tests/e2e/admin-products.spec.ts` (filtering, tab navigation, validation, CRUD round-trip with cleanup)**
- [ ] **Step 4: Verify & commit**

---

### Task 4: Inventory Manager (Split 1,171L Monolith)

**Files:**
- Create: `components/admin/inventory/inventory-table.tsx`, `components/admin/inventory/inventory-inline-cell.tsx`, `components/admin/inventory/inventory-bulk-dialogs.tsx`, `components/admin/inventory/inventory-types.ts`
- Modify: `components/admin/admin-inventory-manager.tsx`, `app/(admin)/admin/inventory/page.tsx`
- Test: reuse `tests/unit/inventory-inline-update.test.ts` + add `tests/e2e/admin-inventory.spec.ts`

**Interfaces:**
- Splits 1,171-line `admin-inventory-manager.tsx` into 4 focused modules (`< 350` lines each).
- Preserves inline stock update, low/out-of-stock filters, CSV export, and 3-stage bulk adjustment (`ADD` / `SET` prompt → eligibility preview → execution summary) inside native `<Dialog>` / `.glass-strong` bulk bar.

- [ ] **Step 1: Split & rewrite inventory modules using semantic tokens + `Dialog` + `useToast()`**
- [ ] **Step 2: Write `tests/e2e/admin-inventory.spec.ts`**
- [ ] **Step 3: Verify (`typecheck`, `lint`, `vitest`, `next build`, `admin-inventory.spec.ts`) & commit**

---

### Task 5: Categories, Offers & Hero Slides (Side-Sheet Editors)

**Files:**
- Create: `components/admin/categories/category-form-sheet.tsx`, `components/admin/offers/offer-form-sheet.tsx`, `components/admin/offers/offers-table.tsx`
- Modify: `components/admin/admin-categories-manager.tsx`, `components/admin/admin-offers-manager.tsx`, `components/admin/admin-hero-slides-manager.tsx`
- Modify: `app/(admin)/admin/categories/page.tsx`, `app/(admin)/admin/offers/page.tsx`, `app/(admin)/admin/hero-slides/page.tsx`
- Test: reuse `tests/unit/admin-hero-slides-manager.test.ts` + add `tests/e2e/admin-merchandising.spec.ts`

**Interfaces:**
- Splits `admin-categories-manager.tsx` (604L) and `admin-offers-manager.tsx` (777L) into `< 350`-line modules using Plan 1 `Sheet` side-sheet editors so table/list context stays visible.
- Rewrites `admin-hero-slides-manager.tsx` (350L) cleanly with semantic tokens & toast feedback.

- [ ] **Step 1: Split & rewrite Categories, Offers, and Hero Slides**
- [ ] **Step 2: Write `tests/e2e/admin-merchandising.spec.ts`**
- [ ] **Step 3: Verify & commit**

---

### Task 6: Customers, Abandoned Carts & Reviews

**Files:**
- Create: `components/admin/customers/customer-detail-sheet.tsx`, `components/admin/customers/customer-orders-table.tsx`, `components/admin/abandoned/abandoned-carts-table.tsx`, `components/admin/reviews/reviews-table.tsx`
- Modify: `components/admin/admin-customers-manager.tsx`, `components/admin/admin-abandoned-carts-manager.tsx`, `components/admin/admin-reviews-manager.tsx`
- Modify: `app/(admin)/admin/customers/page.tsx`, `app/(admin)/admin/customers/[id]/page.tsx`, `app/(admin)/admin/abandoned-checkouts/page.tsx`, `app/(admin)/admin/reviews/page.tsx`
- Test: `tests/e2e/admin-customers.spec.ts`

**Interfaces:**
- Splits `admin-customers-manager.tsx` (524L), `customers/[id]/page.tsx` (458L), `admin-abandoned-carts-manager.tsx` (550L), and `admin-reviews-manager.tsx` (497L) into `< 350`-line modules with semantic tokens, `InsetList`/`Badge`, `Sheet` quick inspection, and `Dialog` confirmations.

- [ ] **Step 1: Split & rewrite Customers list & detail, Abandoned Carts, and Reviews**
- [ ] **Step 2: Write `tests/e2e/admin-customers.spec.ts`**
- [ ] **Step 3: Verify & commit**

---

### Task 7: Dashboard, Analytics & Risk Center

**Files:**
- Create: `components/admin/dashboard/dashboard-sections.tsx`, `components/admin/risk/risk-queue-table.tsx`, `components/admin/analytics/analytics-charts.tsx`
- Modify: `components/admin/admin-dashboard-sales-chart.tsx`, `components/admin/admin-risk-manager.tsx`
- Modify: `app/(admin)/admin/page.tsx`, `app/(admin)/admin/analytics/page.tsx`, `app/(admin)/admin/risk/page.tsx`
- Test: `tests/e2e/admin-intelligence.spec.ts`

**Interfaces:**
- Dashboard uses `AdminKpiCard` (revenue, orders, AOV, conversion, low stock, risk queue), semantic SVG sales chart (`currentColor`/CSS var tokens — works seamlessly in Light & Dark), recent orders, and low-stock list.
- Splits `admin/page.tsx` (468L), `admin/analytics/page.tsx` (381L), and `admin-risk-manager.tsx` (567L) into `< 350`-line modules.

- [ ] **Step 1: Rewrite Dashboard, Sales Chart, Analytics, and Risk Center using semantic CSS tokens (zero hard-coded SVG hex)**
- [ ] **Step 2: Write `tests/e2e/admin-intelligence.spec.ts`**
- [ ] **Step 3: Verify & commit**

---

### Task 8: Settings, Staff Admins, Notifications & Audit Logs

**Files:**
- Create: `components/admin/settings/settings-tabs.tsx`, `components/admin/admins/admins-table.tsx`, `components/admin/admins/invite-admin-sheet.tsx`
- Modify: `components/admin/admin-password-change-form.tsx`, `components/admin/admin-audit-logs-manager.tsx`
- Modify: `app/(admin)/admin/settings/page.tsx`, `app/(admin)/admin/admins/page.tsx`, `app/(admin)/admin/notifications/page.tsx`, `app/(admin)/admin/audit-logs/page.tsx`, `app/(admin)/admin/[section]/page.tsx`
- Test: `tests/e2e/admin-system.spec.ts`

**Interfaces:**
- Splits `settings/page.tsx` (605L), `admins/page.tsx` (518L), and `audit-logs-manager.tsx` (380L) into `< 350`-line modules.
- Uses Plan 1 `Tabs` on Settings (eliminating the `useEffect` `setActiveTab` and `fetchSettings` ESLint warnings) and `fetchStaff` warning in `admins/page.tsx`.
- Replaces all `alert()` / inline banner inconsistencies with `useToast()` + accessible `role="alert"` errors.

- [ ] **Step 1: Split & rewrite Settings, Admins, Notifications, and Audit Logs (clearing all 3 admin ESLint warnings)**
- [ ] **Step 2: Write `tests/e2e/admin-system.spec.ts`**
- [ ] **Step 3: Verify (`npm run lint` drops from 5 → 1 warning in `wishlist-provider.tsx`) & commit**

---

### Task 9: Unlock Dark Mode on Admin, Remove `--admin-*` Tokens & Phase 3 Gate

**Files:**
- Modify: `app/(admin)/admin/layout.tsx` (remove `data-theme="light"` pin and `style={{ colorScheme: "light" }}`)
- Modify: `components/admin/admin-sidebar.tsx` (remove `data-theme="light"` pin from `AdminMobileNav` portal)
- Modify: `app/globals.css` (delete legacy `--admin-*` variables)
- Modify: `tests/e2e/theme-switcher.spec.ts` (update admin test: `/admin` now honors Dark Mode seamlessly with zero severe axe violations!)
- Modify: `docs/superpowers/notes/2026-12-17-baseline.md` (append "After Plan 3" gate table)

- [ ] **Step 1: Unlock dark mode on `/admin`, remove `--admin-*` tokens from `globals.css`, update `theme-switcher.spec.ts`**
- [ ] **Step 2: Run token purity scan across all `app/(admin)` and `components/admin` files (target: `0` raw hex / Tailwind palette hits)**
- [ ] **Step 3: Run full Phase 3 gate (`typecheck`, `lint`, `npm run test`, `npx next build`, full 5-project `npx playwright test`)**
- [ ] **Step 4: Capture & visually inspect Light + Dark screenshots of `/admin`, `/admin/orders`, `/admin/products`, `/admin/inventory`, `/admin/settings` at `360`, `768`, `1440px`; fix any defect**
- [ ] **Step 5: Update baseline notes, whole-branch review, merge to `main`, push**
