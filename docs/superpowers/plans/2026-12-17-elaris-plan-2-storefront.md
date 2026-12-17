# Elaris Plan 2 — Storefront Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign and rebuild the entire customer-facing Elaris storefront and account experience using Plan 1's liquid-glass warm editorial design system, splitting oversized monoliths into focused modules and activating Light/Dark/Auto theme switching across the storefront while keeping Admin safely light until Plan 3.

**Architecture:** All customer UI is composed from Plan 1's `components/ui/*` primitives and semantic tokens only (zero raw hex or Tailwind palette classes). Server Components stay default; interactive islands (`SiteHeader`, `MobileTabBar`, `CommandPalette`, `QuickAddSheet`, PDP gallery/buy-box, Cart, Checkout steps) consume existing `features/*`, `app/api/*`, `CartProvider`, and `WishlistProvider` without changing database schema or server-side pricing/stock/payment authority. Oversized monoliths (`site-header.tsx`, `product-detail.tsx`, `checkout-shell.tsx`, `cart-page.tsx`) are split into single-responsibility modules under 400 lines each.

**Tech Stack:** Next.js 16.3 App Router (React 19 `<ViewTransition>`), Tailwind CSS 4, TypeScript strict, Plan 1 `components/ui/*` + `lib/ui/*`, Vitest 4, Playwright 1.63 (5-device matrix) + `@axe-core/playwright`.

**Spec:** `docs/superpowers/specs/2026-12-17-elaris-redesign-design.md` (§1.6, §2, §4, §5)

**This is plan 2 of 5.** Built directly on Plan 1 (merged to `main` at `5c549fc`).

## Global Constraints

- Colors via semantic tokens only (`bg-background`, `bg-surface`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `text-accent`, `border-border`, `border-border-strong`, `.glass`, `.glass-strong`, `.glass-subtle`); zero raw hex or Tailwind palette classes (`stone-*`, `amber-*`, `gray-*`, `zinc-*`, `white`, `black`) in any storefront/account file this plan creates or rewrites.
- Liquid glass on chrome only (header, floating mobile tab bar, sheets, drawers, command palette, sticky filter bar, sticky mobile buy bar, toasts); product imagery and body copy stay on solid surfaces.
- Instrument Serif (`font-display`) strictly for headings ≥ 28px; Onest (`font-sans`) for all UI/body; `.tabular` for prices/counts; inputs ≥ 16px (`text-base`).
- Touch targets ≥ 44×44px; respect `env(safe-area-inset-bottom)` on mobile bottom bars; zero horizontal overflow at 360 / 390 / 768 / 1024 / 1440px.
- Zero new runtime dependencies; keep existing business logic, API contracts, Prisma schema, and Better Auth untouched.
- Keep `components/home/hero-slider.tsx`'s `shouldAutoplayHero` export intact (unit-tested by `tests/unit/hero-slider.test.ts`).
- Keep `StorefrontLayout` free of `await headers()` / `await cookies()` (preserves ISR and bfcache).
- Split target: every new or rewritten storefront component file stays under ~400 lines.
- Zero new ESLint warnings (avoid `setState` inside `useEffect`; use `useSyncExternalStore` or event handlers).

## Review Focus

1. Mobile bottom tab bar overlapping PDP sticky Add-to-Bag bar or Checkout submit CTA → tab bar MUST hide on `/products/*` and `/checkout*`, and page bottom padding MUST clear the tab bar on all other mobile pages. Pinned in Task 1 & Task 5 e2e.
2. Command palette (`⌘K` / `Ctrl+K`) triggered while typing inside an `<input>` or `<textarea>` → ignore plain `/` shortcuts when focus is in an editable field; `⌘K`/`Ctrl+K` opens cleanly and Escape restores focus. Pinned in Task 1 e2e.
3. Shop filters + "Load more" pagination + back button → URL query params (`category`, `size`, `color`, `price`, `sort`, `q`, `page`) stay in sync, removing a chip resets `page=1`, and invalid `?page=-5` or `?page=abc` clamps safely to `1`. Pinned in Task 4 unit + e2e.
4. Checkout Bangladesh phone validation (`01712345678`, `+8801712345678`, `8801712345678`, `"01234"` invalid, `"abc"` invalid) and rapid double-click on Place Order → normalizes valid BD numbers, blocks invalid prefixes, and prevents duplicate submission while in flight. Pinned in Task 7 unit + e2e.
5. Activating `themeInitScript` in root layout before Plan 3 migrates Admin → Storefront/Account switch seamlessly between Light/Dark/Auto with zero flash, while `/admin` stays locked to `data-theme="light"` so unmigrated admin pages never turn half-dark. Pinned in Task 10 e2e.

---

### Task 1: Storefront Shell, Command Palette & Mobile Tab Bar

**Files:**
- Create: `lib/ui/use-media-query.ts`, `lib/ui/use-scroll-direction.ts`, `lib/ui/recent-searches.ts`
- Create: `components/layout/mega-menu.tsx`, `components/layout/command-palette.tsx`, `components/layout/mobile-tab-bar.tsx`
- Modify: `components/layout/announcement-bar.tsx`, `components/layout/site-header.tsx`, `components/layout/footer.tsx`
- Modify: `app/(storefront)/layout.tsx`, `app/(account)/layout.tsx`
- Test: `tests/unit/recent-searches.test.ts`, `tests/e2e/storefront-shell.spec.ts`

**Interfaces:**
- Produces: `useMediaQuery(query: string): boolean` (`useSyncExternalStore`, SSR snapshot `false`); `useScrollDirection(): { scrolled: boolean; direction: "up" | "down" }`.
- Produces: `readRecentSearches(): string[]`, `pushRecentSearch(term: string): string[]`, `clearRecentSearches(): void` (storage key `"elaris-recent-searches"`, max 6 deduped case-insensitively, trims whitespace, ignores `< 2` chars, survives throwing `localStorage`).
- Produces: `<SiteHeader initialCategories?: CategoryNavItem[] />` — desktop `.glass` sticky bar (condenses height on `scrolled`), DB-driven `<MegaMenu>` on Women/Men/Accessories hover/click/keyboard, search trigger opening `<CommandPalette>` (`⌘K`/`Ctrl+K`, debounced `/api/search/suggest?q=`, recent searches, Enter → `/search?q=`), `<ThemeToggle />` compact trigger, Wishlist/Account/Bag (`openDrawer()`) `IconButton`s with live counts. Mobile `< lg`: slim `.glass` top header (brand wordmark, search icon, theme cycle icon).
- Produces: `<MobileTabBar />` — fixed floating `.glass` pill bar (`< lg` only, respects `env(safe-area-inset-bottom)`): Home (`/`), Shop (`/shop`), Search (opens `<CommandPalette>`), Bag (badge count, opens `CartDrawer`), Account (`/account`). Returns `null` when `pathname.startsWith("/products/")` or `pathname.startsWith("/checkout")`.
- Modifies: `StorefrontLayout` and `AccountLayout` wrap children in `<ToastProvider>`, add `pb-24 lg:pb-0` main clearance for `<MobileTabBar />`, mount `<CartDrawer />` and `<MobileTabBar />` (removing duplicate non-lazy `FloatingAssistant` in AccountLayout in favor of `FloatingAssistantLazy`).

- [ ] **Step 1: Write failing unit & e2e tests**

```ts
// tests/unit/recent-searches.test.ts
import { describe, expect, it } from "vitest";
import { addRecentSearchTerm } from "@/lib/ui/recent-searches";
// pure helper: dedupes case-insensitively, moves match to front, trims, ignores <2 chars, caps at 6
```

```ts
// tests/e2e/storefront-shell.spec.ts
// 1. Desktop (1440): Ctrl/Meta+K opens CommandPalette dialog, typing "shawl" loads /api/search/suggest items, Escape closes & restores focus.
// 2. Mobile (360 / mobile-webkit): MobileTabBar is visible on / and /shop with 5 nav items (Home, Shop, Search, Bag, Account), and hidden on /products/* and /checkout.
// 3. No horizontal overflow and zero serious/critical axe violations on header/footer/mobile-tab-bar.
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/unit/recent-searches.test.ts` → FAIL.

- [ ] **Step 3: Implement hooks, `recent-searches.ts`, `MegaMenu`, `CommandPalette`, `SiteHeader`, `MobileTabBar`, `Footer`, and layout updates**

Ensure `site-header.tsx` stays < 280 lines by delegating mega-menu and command palette cleanly. Ensure `CommandPalette` ignores `/` when focused element is `INPUT`/`TEXTAREA`/`SELECT`/`isContentEditable`, while `⌘K`/`Ctrl+K` works globally.

- [ ] **Step 4: Run tests & gates** — `npx vitest run tests/unit/recent-searches.test.ts` → PASS; `npm run typecheck`, `npm run lint` (0 new warnings), `npx next build`, `npx playwright test tests/e2e/storefront-shell.spec.ts` (all 5 projects) → PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/ui components/layout "app/(storefront)/layout.tsx" "app/(account)/layout.tsx" tests/unit/recent-searches.test.ts tests/e2e/storefront-shell.spec.ts
git commit -m "feat(storefront): liquid-glass header, mega-menu, command palette, and mobile tab bar"
```

---

### Task 2: Homepage & Editorial Hero

**Files:**
- Create: `components/home/category-rail.tsx`, `components/home/product-rail.tsx`, `components/home/editorial-split.tsx`, `components/home/newsletter-strip.tsx`
- Modify: `components/home/hero-slider.tsx` (preserve `shouldAutoplayHero` and `section.elaris-hero` selector for `tests/e2e/home.spec.ts`), `app/(storefront)/page.tsx`, `app/(storefront)/loading.tsx`
- Test: extend `tests/e2e/home.spec.ts` (axe light check, hero LCP `priority` image, newsletter form feedback via `useToast`, zero overflow across all 5 devices)

**Interfaces:**
- Preserves: `shouldAutoplayHero({ reducedMotion, hasInteracted }): boolean` and `<HeroSlider slides?: Slide[] />`.
- Homepage sections in exact spec §2 order (no filler):
  1. Campaign Hero (`HeroSlider`, admin-managed DB slides, Instrument Serif headline ≥ 40px, first slide `priority` + `fetchPriority="high"`, glass slide-control pill)
  2. Category Tiles Rail (`CategoryRail`, 4 curated department/deals tiles, snap-x horizontal rail on mobile / 4-col grid on desktop, 3:4 portrait imagery with subtle bottom legibility scrim)
  3. "New In" Swipeable Rail (`ProductRail`, horizontal snap rail on mobile / 4-col grid on desktop, uses `ProductCard`)
  4. Editorial Lookbook Split (`EditorialSplit`, Women & Men dual feature with clean framing)
  5. Active Offers Strip (pulls live active promotion/offers CTA → `/offers`)
  6. Trust Row (4 concise pillars using `storePolicies` values so shipping threshold `৳3,000` and `14-day` return copy match `config/store.ts` — fixes current homepage mismatch that hardcoded `৳5,000` / `7-day`!)
  7. Newsletter Signup (`NewsletterStrip`, posts to `/api/newsletter`, displays confirmation/error via `useToast()`)

- [ ] **Step 1: Extend `tests/e2e/home.spec.ts` with axe, overflow, and newsletter assertions; run RED check against current homepage**
- [ ] **Step 2: Implement the 4 home section components, rewrite `HeroSlider` & `app/(storefront)/page.tsx` & `loading.tsx`**
- [ ] **Step 3: Run `npx vitest run tests/unit/hero-slider.test.ts`, `npm run typecheck`, `npm run lint`, `npx next build`, `npx playwright test tests/e2e/home.spec.ts` (all 5 projects) → PASS; visually inspect 360 & 1440 screenshots**
- [ ] **Step 4: Commit**

```bash
git add components/home "app/(storefront)/page.tsx" "app/(storefront)/loading.tsx" tests/e2e/home.spec.ts
git commit -m "feat(storefront): editorial homepage, snap rails, offers strip, and newsletter"
```

---

### Task 3: Product Card & Quick-Add Sheet

**Files:**
- Create: `components/product/quick-add-sheet.tsx`
- Modify: `components/product/product-card.tsx`
- Test: `tests/e2e/product-card.spec.ts`

**Interfaces:**
- Produces: `<ProductCard product: CatalogProduct; priority?: boolean />`:
  - 4:5 aspect-ratio image frame (`aspect-[4/5]`), solid `bg-muted` backdrop (never glass behind photo), wrapped in React `<ViewTransition name={`product-img-${product.slug}`}>`.
  - Hover swaps smoothly to `product.images[1]` when present (CSS opacity crossfade, respects reduced motion).
  - Top-left badges (max 2): Sale % (`accent`), New (`neutral`), Low stock (`warning` when total available stock `1..4`), Sold out (`danger`).
  - Top-right `WishlistButton` (`glass-subtle` 44px touch circle).
  - Desktop (`>= lg`): hover-reveal bottom `.glass-strong` quick-add bar showing available size pills; clicking a size calls `addItem` from `useCart()` and triggers `toast({ title: "Added to bag", description: ..., tone: "success" })`.
  - Mobile (`< lg`): subtle `+` / `"Quick add"` `.glass-subtle` trigger button opening `<QuickAddSheet>` (Plan 1 `Sheet` with color/size variant picker and Add to Bag button).
  - Below image: category micro-label, 1-line truncated title, `<Price amountMinor compareAtMinor />`, and up to 4 color dots (`+N` overflow).

- [ ] **Step 1: Write failing `tests/e2e/product-card.spec.ts`** (desktop hover quick-add increments bag count & shows toast; mobile quick-add button opens `Sheet`, selects size, adds to bag; wishlist heart toggles `aria-pressed`; axe clean).
- [ ] **Step 2: Run RED check** — `npx playwright test tests/e2e/product-card.spec.ts --project=desktop-chromium` → FAIL.
- [ ] **Step 3: Implement `QuickAddSheet` and rewrite `ProductCard`** (keep both < 250 lines).
- [ ] **Step 4: Run `npm run typecheck`, `npm run lint`, `npx next build`, `npx playwright test tests/e2e/product-card.spec.ts` (all 5 projects) → PASS.**
- [ ] **Step 5: Commit**

```bash
git add components/product/product-card.tsx components/product/quick-add-sheet.tsx tests/e2e/product-card.spec.ts
git commit -m "feat(storefront): 4:5 product card with view transitions and desktop/mobile quick-add"
```

---

### Task 4: Shop Catalog, URL Filters, Density Toggle & Search Page

**Files:**
- Create: `lib/ui/shop-url.ts`, `components/shop/active-filter-chips.tsx`, `components/shop/load-more-grid.tsx`
- Modify: `components/shop/shop-filters.tsx`, `components/shop/shop-filter-drawer.tsx`, `components/shop/shop-controls.tsx`, `components/shop/shop-catalog-view.tsx`, `app/(storefront)/shop/page.tsx`, `app/(storefront)/shop/loading.tsx`, `app/(storefront)/search/page.tsx`
- Test: `tests/unit/shop-url.test.ts`, `tests/e2e/shop.spec.ts`

**Interfaces:**
- Produces: `parseShopParams(raw: Record<string, string | string[] | undefined>): ShopQueryState` (clamps invalid `page` like `"-5"` / `"abc"` to `1`, normalizes `sort`, `density: "cozy" | "compact"`, `category`, `size`, `color`, `price`, `q`, `inStock`); `buildShopUrl(state: Partial<ShopQueryState>): string` (omits default values, resets `page` when filter changes).
- Produces: `<ActiveFilterChips />` — sticky `.glass` bar below header showing removable filter pills (`Chip`) + `"Clear all"` action when ≥ 1 filter is active.
- Produces: `<ShopFilterDrawer />` — rebuilt on Plan 1 `Sheet` (`side="bottom"` on mobile, desktop uses sidebar `<ShopFilters>`).
- Produces: `<ShopControls />` — product count (`.tabular`), `Select` sort dropdown, `Segmented` density toggle (`Cozy` 2/3-col vs `Compact` 2/4-col), and mobile `"Filters"` button with active count badge.
- Produces: `<LoadMoreGrid />` — renders initial SSR `products` + `"Load more"` button that fetches `/api/products?...&page=N`, appends products, and updates URL via `window.history.replaceState` so `?page=N` persists on reload/back navigation! (Extend `app/api/products/route.ts` to also forward `sort`, `minPrice`/`maxPrice`, `inStock` if not already forwarded — read-only additive query params.)
- Fixes pre-existing `/shop` horizontal overflow across 360 / 390 / 768 / 1024 / 1440px.
- Rebuilds `app/(storefront)/search/page.tsx` with clean search input, instant results grid, `EmptyState` with popular category links.

- [ ] **Step 1: Write failing `tests/unit/shop-url.test.ts` and `tests/e2e/shop.spec.ts`** (URL param clamping, filter chip add/remove, mobile `Sheet` filter open/apply, sort, density switch, "Load more" updates `?page=2`, zero horizontal overflow, axe clean).
- [ ] **Step 2: Run RED checks** — `npx vitest run tests/unit/shop-url.test.ts` → FAIL.
- [ ] **Step 3: Implement `shop-url.ts`, shop components, `/shop` page/loading, `/search` page, and additive sort/price forwarding in `app/api/products/route.ts`**.
- [ ] **Step 4: Run `npx vitest run tests/unit/shop-url.test.ts`, `npm run typecheck`, `npm run lint`, `npx next build`, `npx playwright test tests/e2e/shop.spec.ts` (all 5 projects) → PASS.**
- [ ] **Step 5: Commit**

```bash
git add lib/ui/shop-url.ts components/shop "app/(storefront)/shop" "app/(storefront)/search" app/api/products/route.ts tests/unit/shop-url.test.ts tests/e2e/shop.spec.ts
git commit -m "feat(storefront): URL-driven shop filters, glass chip bar, load-more pagination, and search page"
```

---

### Task 5: Product Detail Page (Split 48 KB Monolith)

**Files:**
- Create: `lib/ui/recently-viewed.ts`
- Create: `components/product/pdp-gallery.tsx`, `components/product/pdp-buy-box.tsx`, `components/product/pdp-size-guide-sheet.tsx`, `components/product/pdp-details-tabs.tsx`, `components/product/pdp-mobile-bar.tsx`, `components/product/recently-viewed.tsx`
- Modify: `components/product/product-detail.tsx` (thin orchestrator < 250 lines), `app/(storefront)/products/[slug]/loading.tsx`
- Test: `tests/unit/recently-viewed.test.ts`, `tests/e2e/pdp.spec.ts`

**Interfaces:**
- Produces: `pushRecentlyViewed(item: RecentlyViewedItem)` / `readRecentlyViewed(excludeSlug?: string): RecentlyViewedItem[]` (caps at 8, dedupes by slug, survives throwing `localStorage`).
- `<PdpGallery>`: swipeable mobile carousel with dot indicators, desktop vertical/thumbnail selector, `<ViewTransition name={`product-img-${product.slug}`}>` on primary image (`priority` + `fetchPriority="high"` for LCP < 2.5s), click-to-zoom lightbox (`Dialog`), solid `bg-muted` frame.
- `<PdpBuyBox>`: sticky desktop panel with breadcrumbs, title (`font-display`), `<Rating>`, `<Price>`, color swatches, size `Chip`s showing per-variant stock (`Out of stock` disabled, `"Only N left"` `warning` badge for `1..4`), `"Size guide"` opening `<PdpSizeGuideSheet>` (`Sheet`), `QtyStepper`, `"Add to bag"` (`Button variant="primary"`), `"Express checkout"`, `WishlistButton`, and delivery-date estimate (`storePolicies.shipping`).
- `<PdpMobileBar>`: fixed bottom `.glass-strong` bar (`< lg` only, respects `env(safe-area-inset-bottom)`) showing selected variant price + `"Add to bag"` button (replaces `MobileTabBar` on PDP).
- `<PdpDetailsTabs>`: `Tabs` ("Details", "Delivery & Returns", "Reviews") with verified review list and review submission form (if existing).
- `<ProductDetail>`: orchestrates gallery, buy box, details tabs, `"Complete the look"` (`relatedProducts` rail), `<RecentlyViewed />`, and `<PdpMobileBar />`. Every file < 350 lines.

- [ ] **Step 1: Write failing `tests/unit/recently-viewed.test.ts` and `tests/e2e/pdp.spec.ts`** (variant selection updates price/stock, size guide `Sheet` opens & closes, lightbox zoom `Dialog`, mobile sticky Add-to-Bag bar visible while `MobileTabBar` hidden, Add to Bag opens drawer or shows toast, recently viewed renders on second product visit, axe clean, zero overflow).
- [ ] **Step 2: Run RED checks** — `npx vitest run tests/unit/recently-viewed.test.ts` → FAIL.
- [ ] **Step 3: Implement all modular PDP components and slim `product-detail.tsx` + `loading.tsx`**.
- [ ] **Step 4: Run `npx vitest run tests/unit/recently-viewed.test.ts`, `npm run typecheck`, `npm run lint`, `npx next build`, `npx playwright test tests/e2e/pdp.spec.ts` (all 5 projects) → PASS; inspect 390 & 1440 screenshots.**
- [ ] **Step 5: Commit**

```bash
git add lib/ui/recently-viewed.ts components/product "app/(storefront)/products" tests/unit/recently-viewed.test.ts tests/e2e/pdp.spec.ts
git commit -m "feat(storefront): modular PDP with swipe gallery, zoom, per-variant buy box, and mobile bar"
```

---

### Task 6: Cart Drawer & Cart Page

**Files:**
- Create: `components/cart/free-shipping-bar.tsx`, `components/cart/cart-item-row.tsx`
- Modify: `components/cart/cart-drawer.tsx`, `components/cart/cart-page.tsx`, `app/(storefront)/cart/page.tsx`
- Test: `tests/e2e/cart.spec.ts`

**Interfaces:**
- Produces: `<FreeShippingBar subtotalMinor: number; thresholdMinor?: number />` — reads `storePolicies.shipping.freeThreshold * 100` (`৳3,000`), displays remaining amount (`.tabular`) or unlocked complimentary delivery badge (`text-success`) with smooth width progress bar.
- Rewrites `<CartDrawer>` on Plan 1 `Sheet` (`side="right"` on desktop, `side="bottom"` on mobile): `<FreeShippingBar>`, `<CartItemRow>` list (using `QtyStepper` + remove `IconButton`), server subtotal, primary `"Checkout"` and outline `"View bag"` actions, `EmptyState` when empty.
- Rewrites `<CartPageContent>` (< 350 lines): 2-column layout (`items` + sticky `.glass` order summary card), coupon input calling `/api/coupons/validate`, server-recalculated totals, `EmptyState` with CTA to `/shop`.

- [ ] **Step 1: Write failing `tests/e2e/cart.spec.ts`** (add item → drawer opens with item & free-shipping bar → increment/decrement via `QtyStepper` updates subtotal → `/cart` page applies/rejects coupon cleanly → removing item shows `EmptyState` → axe clean, zero overflow).
- [ ] **Step 2: Run RED check** — `npx playwright test tests/e2e/cart.spec.ts --project=desktop-chromium` → FAIL.
- [ ] **Step 3: Implement `FreeShippingBar`, `CartItemRow`, `CartDrawer`, and `CartPageContent`**.
- [ ] **Step 4: Run `npm run typecheck`, `npm run lint`, `npx next build`, `npx playwright test tests/e2e/cart.spec.ts` (all 5 projects) → PASS.**
- [ ] **Step 5: Commit**

```bash
git add components/cart "app/(storefront)/cart" tests/e2e/cart.spec.ts
git commit -m "feat(storefront): glass sheet cart drawer, free-shipping progress, and cart page"
```

---

### Task 7: Single-Page Accordion Checkout, Success & Order Tracking

**Files:**
- Create: `lib/checkout/bd-locations.ts` (Bangladesh divisions → districts → areas + `normalizeBdPhone(raw: string): string | null`)
- Create: `components/checkout/checkout-contact-step.tsx`, `components/checkout/checkout-address-step.tsx`, `components/checkout/checkout-payment-step.tsx`, `components/checkout/checkout-summary.tsx`
- Modify: `components/checkout/checkout-shell.tsx` (thin orchestrator < 280 lines; preserve `/api/orders`, `/api/coupons/validate`, idempotency key, sessionStorage PII hygiene)
- Modify: `app/(storefront)/checkout/success/page.tsx`, `app/(storefront)/track/page.tsx`, `app/(storefront)/track/[orderNumber]/page.tsx`
- Modify: `tests/e2e/checkout.spec.ts` (fix stale `/products/black-linen-shirt` slug by discovering a real product from `/shop` and verify full guest checkout + rapid double-submit protection + JSON-LD + order tracking)
- Test: `tests/unit/bd-locations.test.ts`, `tests/e2e/checkout.spec.ts`

**Interfaces:**
- Produces: `BD_DIVISIONS`, `getDistrictsForDivision(division: string): string[]`, `normalizeBdPhone(raw: string): string | null` (accepts `01[3-9]\d{8}`, `+8801[3-9]\d{8}`, `8801[3-9]\d{8}` with optional spaces/dashes; returns canonical `+8801XXXXXXXXX` or `null`).
- `<CheckoutShell>`: single-page collapsible accordion steps (1. Contact → 2. Address with Division / District / Area → 3. Delivery speed → 4. Payment: COD, bKash, Nagad, SSLCommerz), guest-first, sticky `.glass` `<CheckoutSummary>` with coupon validation, `Button loading={loading}` preventing duplicate submit, zero `setState` in `useEffect` (read `sessionStorage` in lazy state initializer!).
- Success page & `/track` + `/track/[orderNumber]`: editorial confirmation card with order number, status timeline, copy order number action (toast confirmation), and printable receipt link.

- [ ] **Step 1: Write failing `tests/unit/bd-locations.test.ts`** (valid `017...`, `+88018...`, `880-19...`, spaces; rejects `012...`, short, non-digits, empty; verifies districts exist for all 8 Bangladesh divisions).
- [ ] **Step 2: Run RED check** — `npx vitest run tests/unit/bd-locations.test.ts` → FAIL.
- [ ] **Step 3: Implement `bd-locations.ts`, the 4 checkout step modules, slim `CheckoutShell`, success page, tracking pages, and update `tests/e2e/checkout.spec.ts`** (also update `tests/e2e/release-gate.spec.ts` & `vitals.spec.ts` `PDP_URL` if hardcoded to removed `/products/black-linen-shirt` — verify first!).
- [ ] **Step 4: Run `npx vitest run tests/unit/bd-locations.test.ts`, `npm run typecheck`, `npm run lint` (confirm checkout warning drops!), `npx next build`, `npx playwright test tests/e2e/checkout.spec.ts` (all 5 projects) → PASS.**
- [ ] **Step 5: Commit**

```bash
git add lib/checkout components/checkout "app/(storefront)/checkout" "app/(storefront)/track" tests/unit/bd-locations.test.ts tests/e2e/checkout.spec.ts
git commit -m "feat(storefront): single-page accordion checkout with BD locations, phone validation, and tracking"
```

---

### Task 8: Account Area (Telegram Inset Lists) & Auth Flows

**Files:**
- Create: `components/account/order-timeline.tsx`
- Modify: `app/(account)/account/page.tsx`, `app/(account)/account/orders/page.tsx`, `app/(account)/account/orders/[id]/page.tsx`, `app/(account)/account/wishlist/page.tsx`, `app/(account)/account/[section]/page.tsx`
- Modify: `components/account/login-form.tsx`, `register-form.tsx`, `otp-form.tsx`, `forgot-password-form.tsx`, `reset-password-form.tsx`, `wishlist-preview.tsx`
- Modify: `app/(storefront)/login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`
- Test: `tests/e2e/auth-account.spec.ts`

**Interfaces:**
- Account hub (`/account`) uses Plan 1 `InsetList` + `InsetListItem` grouped like Telegram Settings (Orders, Wishlist, Addresses, Profile, Security, Support, Theme toggle row).
- Order detail (`/account/orders/[id]`) renders `<OrderTimeline>` matching `features/orders/state-machine.ts` statuses, line items, shipping address, and totals.
- Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`) use a clean split editorial layout on desktop / centered paper card on mobile with Plan 1 `Input`, `Button`, and `useToast()`.

- [ ] **Step 1: Write failing `tests/e2e/auth-account.spec.ts`** (login/register/forgot-password render cleanly with zero axe violations & zero overflow, invalid login shows accessible alert error, unauthenticated `/account` redirects to `/login?callbackUrl=/account`).
- [ ] **Step 2: Run RED check** — `npx playwright test tests/e2e/auth-account.spec.ts --project=desktop-chromium`.
- [ ] **Step 3: Redesign all account pages, `OrderTimeline`, auth forms, and auth pages using semantic tokens and Plan 1 primitives**.
- [ ] **Step 4: Run `npm run typecheck`, `npm run lint`, `npx next build`, `npx playwright test tests/e2e/auth-account.spec.ts` (all 5 projects) → PASS.**
- [ ] **Step 5: Commit**

```bash
git add components/account "app/(account)" "app/(storefront)/login" "app/(storefront)/register" "app/(storefront)/forgot-password" "app/(storefront)/reset-password" tests/e2e/auth-account.spec.ts
git commit -m "feat(account): Telegram-style inset account hub, order timeline, and auth flows"
```

---

### Task 9: Content Pages, Offers, AI Assistant & Error Boundaries

**Files:**
- Modify: `app/(storefront)/offers/page.tsx`, `about/page.tsx`, `contact/page.tsx`, `faq/page.tsx`, `shipping/page.tsx`, `returns/page.tsx`, `privacy/page.tsx`, `terms/page.tsx`, `not-found.tsx`, `app/global-error.tsx`
- Modify: `components/content/policy-content.tsx`, `components/ai/floating-assistant.tsx`
- Test: `tests/e2e/content-pages.spec.ts`

**Interfaces:**
- Every content/policy page uses warm editorial typography, `Breadcrumbs`, semantic tokens, and zero raw palette classes.
- `/offers` showcases live DB coupons/promotions with one-click copy-code button (`useToast()` confirmation) + discounted products grid.
- `/contact` submits to `/api/contact` with Plan 1 form primitives and toast feedback.
- `FloatingAssistant`: `.glass-strong` floating trigger positioned cleanly ABOVE `<MobileTabBar>` on mobile (`bottom-[calc(env(safe-area-inset-bottom)+84px)] lg:bottom-6`) opening a `.glass-strong` chat panel/sheet without overlapping mobile navigation!
- `not-found.tsx` and `app/global-error.tsx` use editorial `EmptyState` styling with retry / return-home `Button`s.

- [ ] **Step 1: Write failing `tests/e2e/content-pages.spec.ts`** (visits `/offers`, `/about`, `/contact`, `/faq`, `/shipping`, `/returns`, `/privacy`, `/terms`, and a 404 route; asserts HTTP 200/404, zero serious axe violations, zero horizontal overflow, and `/contact` form validation).
- [ ] **Step 2: Implement redesigned content/offers/error pages and liquid-glass `FloatingAssistant`**.
- [ ] **Step 3: Run `npm run typecheck`, `npm run lint`, `npx next build`, `npx playwright test tests/e2e/content-pages.spec.ts` (all 5 projects) → PASS.**
- [ ] **Step 4: Commit**

```bash
git add "app/(storefront)/offers" "app/(storefront)/about" "app/(storefront)/contact" "app/(storefront)/faq" "app/(storefront)/shipping" "app/(storefront)/returns" "app/(storefront)/privacy" "app/(storefront)/terms" "app/(storefront)/not-found.tsx" app/global-error.tsx components/content components/ai tests/e2e/content-pages.spec.ts
git commit -m "feat(storefront): editorial content pages, offers, glass AI assistant, and error states"
```

---

### Task 10: Activate Live Storefront Theme Switching, Cleanup Legacy CSS & Phase 2 Gate

**Files:**
- Modify: `app/layout.tsx` (add `suppressHydrationWarning` on `<html>`, inject `themeInitScript` in `<head>` before first paint)
- Modify: `app/(admin)/admin/layout.tsx` (pin `data-theme="light"` wrapper until Plan 3 migrates Admin)
- Modify: `app/globals.css` (remove obsolete `.elaris-ann*`, `.elaris-hero*`, `.elaris-cat*` legacy storefront CSS while keeping `--admin-*` tokens for Plan 3)
- Delete: `tests/e2e/theme-lock.spec.ts`
- Create: `tests/e2e/theme-switcher.spec.ts`
- Modify: `docs/superpowers/notes/2026-12-17-baseline.md` (append "After Plan 2" gate table)

**Interfaces:**
- `tests/e2e/theme-switcher.spec.ts`:
  - With OS `colorScheme: "dark"` and clean storage, `/` renders `[data-theme="dark"]` immediately (`#100E0C` background) with zero serious/critical axe violations on `/`, `/shop`, PDP, `/cart`, `/checkout`, `/login`.
  - Switching theme to Light persists across `page.reload()` without dark flash.
  - `/admin` (unmigrated) remains light (`data-theme="light"` scope) even when user selects dark mode on storefront.
- Token purity audit: grep `app/(storefront)`, `app/(account)`, `components/layout`, `components/home`, `components/product`, `components/shop`, `components/cart`, `components/checkout`, `components/account`, `components/ai`, `components/content` for raw Tailwind palette classes (`bg-stone-`, `text-amber-`, `bg-white`, `bg-black`, etc.) → zero hits.

- [ ] **Step 1: Write `tests/e2e/theme-switcher.spec.ts`, wire `themeInitScript` in `app/layout.tsx`, pin `data-theme="light"` in `AdminLayout`, clean obsolete `.elaris-*` CSS from `globals.css`, delete `theme-lock.spec.ts`**
- [ ] **Step 2: Run full Plan 2 Phase Gate** — `npm run typecheck`, `npm run lint`, `npm run test` (all unit + integration), `npx next build`, `npx playwright test` (ALL specs × ALL 5 projects) → 100% GREEN!
- [ ] **Step 3: Visual screenshot review** — capture & inspect `/`, `/shop`, PDP, `/cart`, `/checkout`, `/login`, `/offers` at 360, 390, 768, and 1440px in BOTH Light and Dark themes; fix any visual flaw before committing.
- [ ] **Step 4: Update baseline notes & commit**

```bash
git add app/layout.tsx "app/(admin)/admin/layout.tsx" app/globals.css tests/e2e docs/superpowers/notes/2026-12-17-baseline.md
git commit -m "feat(storefront): activate live theme switching and record Plan 2 phase gate"
```
