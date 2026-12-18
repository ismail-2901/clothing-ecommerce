# Plan 2 Deferred Minors & Carry-Forward Notes (for Plan 4 QA Hardening)

Source: `.superpowers/sdd/2026-12-17-elaris-plan-2-storefront/progress.md` and Whole-Branch Final Review (`a68310e..ee38a84`).

## Important Findings Fixed Before Merge
- `components/admin/admin-sidebar.tsx:373` — Pinned `AdminMobileNav` `createPortal(..., document.body)` wrapper to `data-theme="light"` + `style={{ colorScheme: "light" }}` so OS/storefront dark mode cannot invert drawer tokens against `bg-white`.

## Carry-Forward Minors
- **Task 1:**
  - `components/layout/command-palette.tsx`: stale `activeIndex` during 220ms debounce window; Clear button lacks `min-w-[44px]`.
  - `components/layout/site-header.tsx`: theme popover Escape does not restore focus to trigger; `/api/categories` fallback fetch lacks `AbortController`.
  - `tests/e2e/storefront-shell.spec.ts`: mega-menu hover behavior and `recent-searches` snapshot caching untested.
- **Task 2:**
  - `app/(storefront)/loading.tsx:8`: hero skeleton `aspect-[4/5]` WebKit grid collapse check.
  - `components/home/category-rail.tsx:78`, `product-rail.tsx:50`: negative margins switch at `sm` vs `md`.
  - `components/home/newsletter-strip.tsx`: guard `res.json()` against non-JSON 502/504 responses; test invalid email branch in E2E.
  - `components/home/hero-slider.tsx`: trailing badge separator on empty `badgeNote`, single-Image `transition-opacity` no-op, Next 16 Image `priority` deprecation, `.tabular` on offers badge.
- **Task 3:**
  - `components/product/product-card.tsx`: desktop quick-add toast omits selected color (`:76-80`); swatch overflow `+N` lacks `sr-only`/`aria-label` (`:232-236`); hover secondary `Image` repeats `alt` inside `Link` (`:117-126`).
  - `tests/e2e/product-card.spec.ts`: assert `backdropFilter === "none"` and exercise `QuickAddSheet` color switching.
- **Task 4:**
  - `app/api/products/route.ts:38-50`: `inStock=yes` direct-API parity & cache key property order vs `toCatalogFilter`.
  - Add dedicated unit tests for `features/catalog/data.ts` `inStock`/tie-breaker and `/api/products` query params.
  - `components/shop/load-more-grid.tsx:91-96`: run deduplication inside functional `setProducts((prev) => ...)`.
- **Task 5:**
  - `components/product/pdp-buy-box.tsx`: `handleShare` clipboard fallback & unmount timer cleanup (`:119-129`); memoize delivery ETA & fixed-zone Friday skip (`:28-46`); avoid wrapping `Rating` `<div>` inside `<button>` (`:149-163`); retire stale `theme-lock` comment (`:310`).
  - `components/product/pdp-details-tabs.tsx`: heading level skip (`h1` -> `h3`); `toLocaleDateString` omits `timeZone` (`:228-232`).
  - `components/product/product-detail.tsx:141-146`: honor `prefers-reduced-motion` on review scroll.
- **Task 6:**
  - `components/cart/cart-drawer.tsx:110`: put `aria-label` on `<section>` instead of generic `<div>`.
  - `components/cart/cart-order-summary.tsx`: `shrink-0` on applied coupon code (`:240-245`); `.tabular` on summary item count (`:176`).
  - `components/cart/free-shipping-bar.tsx:21-22`: guard `subtotalMinor`/`thresholdMinor` with `Number.isFinite`.
  - `components/cart/cart-page.tsx:60`: avoid overriding Breadcrumbs size to `text-xs`.
- **Task 7:**
  - `app/(storefront)/track/[orderNumber]/page.tsx`: hide `PrintReceiptButton` when `!isAuthorized`, add item thumbnails, `key={lookup}`, `break-words` on `h1`.
  - `components/checkout/checkout-payment-step.tsx`: initial `isComplete` checkmark.
  - `components/checkout/checkout-accordion-card.tsx`: dead ternary branch.
  - `components/checkout/checkout-shell.tsx`: `createIdempotencyKey()` called per render; `saveInfo` clears immediately on COD; unguarded `response.json()` in `submit-order`/`checkout-summary`.
  - Unused `AppliedCheckoutCoupon` type; `CopyOrderNumberButton` timer cleanup; `.tabular` on `totalPieces`; track button `size="sm"`.
- **Task 8:**
  - `components/account/order-timeline.tsx`: compact exception duplicate description, detailed exception connector color, `REFUNDED` bar color parity, `aria-current="step"`, retry-attempt timestamp filtering.
  - `app/(account)/account/orders/[id]/page.tsx:292`: underscore on `PARTIALLY_REFUNDED`.
  - `components/account/login-form.tsx:34-59`: loading reset before cart merge/redirect & unverified resend copy.
  - `tests/e2e/auth-account.spec.ts`: add authenticated `/account` E2E & mocked credential error tests.
  - `components/wishlist/wishlist-remove-button.tsx`: avoid duplicate DELETE via `removeItem`.
- **Task 9 & Final Review:**
  - `app/not-found.tsx`: explicit `font-normal` on brand wordmark link.
  - `app/(dev)/styleguide/styleguide-client.tsx:455`: stale `7-day` copy (dev-only route, 404 in prod).
  - `app/(storefront)/products/[slug]/page.tsx:119-122`: escape `<` as `\\u003c` in JSON-LD `<script>`.
  - `app/api/ai/chat/route.ts:35`: align operating hours text with `/contact` (`Sunday – Thursday, 9:00 AM – 6:00 PM BST`).
  - `middleware.ts`: tighten CSP (`script-src` nonce / drop `'unsafe-eval'`) in Plan 4.
  - `app/api/admin/*` & `components/admin/*`: 5 pre-existing `react-hooks/set-state-in-effect` warnings addressed in Plan 3.
