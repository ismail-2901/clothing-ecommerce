# Elaris Redesign & Launch — Design Spec

Date: 2026-12-17
Status: Approved in conversation (sections 1–3), pending written-spec review
Path: Architectural

## 0. Intent

Redesign and harden the existing Elaris single-brand clothing store (Next.js 16,
React 19, Prisma 7, Neon Postgres, Better Auth) so it feels like a top-tier
fashion e-commerce site: fast, smooth, responsive on every device, secure,
easy to understand in seconds, for both customers and admins — with a modern
Telegram-style liquid-glass UI that does not look AI-generated. Everything must
run on free tiers and be launch-ready, with every feature verified.

### What the user decided

| Decision | Choice |
| --- | --- |
| Order | Design system → Storefront → Admin → QA hardening → Launch (tests at every phase) |
| Theme | Light default + dark mode following OS, manual toggle |
| Palette | Warm neutrals (ink / bone / sand) + one accent "Elaris clay" |
| Mobile nav | Floating glass bottom tab bar + slim glass top header; desktop glass header + mega-menu |
| Language | English only; ৳ BDT; layout leaves room for Bangla later |
| Approach | Redesign in place: new design system + rewrite all UI; keep business logic, APIs, DB, auth; split oversized files |
| Hosting | Cloudflare Workers free via OpenNext; fall back to Netlify free if constraints fail |

### Non-goals

- No marketplace/multi-vendor features.
- No schema rewrite; only additive, reversible migrations (e.g. indexes).
- No new heavy UI framework (no shadcn/Radix, no animation library).
- No Bangla translation in this project.

## 1. Design System

### 1.1 Color tokens

Light:

| Token | Hex | Use | Contrast |
| --- | --- | --- | --- |
| `--ink` / foreground | `#1A1714` | Body text, icons | 16.0 on bone |
| `--bone` / background | `#F6F2EC` | Page canvas | — |
| `--paper` / surface | `#FFFDF9` | Cards, inputs | — |
| `--sand` / muted | `#E9E1D6` | Muted fills, skeletons, chips | — |
| `--stone` / muted-fg | `#6B6158` | Secondary text | 5.42 bone / 4.66 sand |
| `--clay` / accent | `#A9481F` | Primary buttons, sale price, badges | 5.18 bone / 5.69 paper; white-on-clay 5.69 |
| `--moss` / success | `#3E6A4A` | Success | 5.60 bone |
| `--ochre` / warning | `#8C5B0E` | Warning | 5.20 bone |
| `--danger` | `#B3261E` | Errors | 5.86 bone |

Rule: clay/ochre small text is not placed on sand (≈4.46 — below AA). On sand
use ink or stone for text.

Dark:

| Token | Hex |
| --- | --- |
| background | `#100E0C` |
| surface | `#1B1815` |
| muted | `#26221E` |
| foreground | `#F6F2EC` (17.3) |
| muted-fg | `#A39A90` (6.38 on surface) |
| accent | `#E0784C` (6.38 bg / 5.86 surface); text on accent = `#100E0C` |

All tokens live in `app/globals.css` as CSS variables mapped through Tailwind 4
`@theme inline`. Components never use raw hex or Tailwind palette colors
(`stone-*`, `amber-*`, etc.) — only semantic tokens.

### 1.2 Liquid glass

- Tokens: `--glass-bg`, `--glass-border`, `--glass-highlight`, `--glass-shadow`,
  `--glass-blur: 20px`, `saturate(180%)`.
- Utility classes: `.glass` (chrome), `.glass-strong` (sheets/drawers),
  `.glass-subtle` (chips over imagery).
- Applied only to chrome: header, mobile tab bar, sheets, drawers, popovers,
  toasts, sticky buy bar, filter chip bar, admin sidebar.
- Fallback to opaque surface when `backdrop-filter` is unsupported, or under
  `prefers-reduced-transparency: reduce` or `prefers-contrast: more`.
- Product imagery and long-form text are never rendered on glass.

### 1.3 Typography

- Display: **Instrument Serif** (400, normal + italic) — large editorial
  headings only (≥ 28px).
- UI/body: **Onest** (variable, 400–700).
- Both self-hosted via `next/font/google`. Inter and Playfair removed.
- Numbers: `font-variant-numeric: tabular-nums` for prices, quantities, tables.
- Scale (rem): 0.75 / 0.8125 / 0.875 / 1 / 1.125 / 1.375 / 1.75 / 2.25 / 3 /
  clamp display (2.5 → 4.75).
- Body min 16px on inputs (prevents iOS zoom).

### 1.4 Shape, elevation, motion

- Radii: 10 / 14 / 20 / 28 px; buttons and chips are pills.
- Shadows: soft, warm-tinted (`rgb(26 23 20 / x)`), 3 levels.
- Motion: 160–240ms, easing `cubic-bezier(.2,.8,.2,1)` ("spring-ish");
  React `<ViewTransition>` (works in Next 16 App Router with no config) for route changes and
  card→PDP image morph. All disabled under `prefers-reduced-motion`.
- Touch targets ≥ 44×44px.

### 1.5 Primitives (`components/ui/*`)

Button, IconButton, Input, Textarea, Select, Checkbox, Radio, Switch, Chip,
Segmented, Tabs, Sheet (bottom sheet ≤ 768px, side drawer above), Dialog,
Toast (+ provider), Skeleton, Badge, Price, Rating, QtyStepper, EmptyState,
Breadcrumbs, InsetList (Telegram-style grouped list), ThemeToggle, Spinner.

- Dialog/Sheet built on native `<dialog>` (`showModal`) → focus trap, Esc,
  inert background, top-layer; Popover API for menus where suitable.
- Body scroll lock while modal; restore focus on close.
- Every primitive: keyboard operable, visible focus ring (clay), aria labels.

### 1.6 Theme switching

- `data-theme` attribute on `<html>`; values `light | dark | system`.
- Inline blocking script in `<head>` reads `localStorage` + `matchMedia` before
  paint (no flash). `suppressHydrationWarning` on `<html>`.
- `theme-color` meta updated for both schemes.

## 2. Storefront UX

| Area | Design |
| --- | --- |
| Header (desktop) | Glass, condenses on scroll; DB-driven mega-menu; search opens ⌘K command palette with instant suggestions + recent searches |
| Mobile chrome | Slim glass top header (logo, search, theme) + floating glass tab bar: Home, Shop, Search, Bag (count), Account. Tab bar hidden on PDP (replaced by sticky Add-to-bag) and checkout. Safe-area insets respected |
| Home | Campaign hero (admin-managed slides), category tiles rail, "New in" snap rail, editorial lookbook split, offers strip, trust row, newsletter |
| Shop | URL-driven filters; sticky glass active-filter chips; bottom-sheet filters (mobile) / sidebar (desktop); sort; density toggle; "Load more" with `?page=` in URL; skeletons |
| Product card | 4:5 image, hover second image, desktop quick-add size chips, mobile quick-add sheet, wishlist heart, sale/new/low-stock badges |
| PDP | Swipe gallery + zoom; sticky buy box; color/size with per-variant stock; size guide sheet; delivery estimate; returns; reviews; complete-the-look; recently viewed; mobile sticky add bar |
| Cart | Drawer for quick edits + full page; coupon; free-shipping progress; server-recalculated totals |
| Checkout | Single page accordion: contact → address (division/district/area) → delivery → payment (COD, bKash, Nagad, SSLCommerz); guest-first; BD phone validation; sticky glass summary; success page with tracking |
| Account | Telegram-style inset lists: orders, order detail with status timeline, wishlist, addresses, profile, security |
| States | Toasts, empty states, error boundaries with retry, custom 404/500 |

## 3. Admin UX

- Telegram-Desktop-like shell: collapsible glass sidebar, top command palette
  (jump to order/product/customer), dark mode.
- Dashboard: revenue, orders, AOV, conversion, low stock, risk queue, sales chart.
- Data tables: sticky headers, URL-saved filters, bulk actions, mobile card view.
- Side-sheet editors keep list context; product editor tabbed
  (Basics / Media / Variants & Stock / SEO).
- Order detail: status timeline enforcing `features/orders/state-machine.ts`,
  invoice/label print, notes.

## 4. Architecture Changes (in place)

- Keep: `app/api/*`, `features/*`, `lib/*` business/services, Prisma schema,
  Better Auth.
- New: `components/ui/*` primitives, `components/layout/*` shell
  (header, tab bar, command palette, theme), `lib/ui/*` hooks
  (`useMediaQuery`, `useScrollDirection`, `useLockBody`).
- Split oversized files into focused units (target < ~400 lines each):
  `product-detail.tsx`, `checkout-shell.tsx`, `admin-inventory-manager.tsx`,
  `admin-product-form.tsx`, `admin-products-manager.tsx`, `site-header.tsx`,
  `admin-offers-manager.tsx`, `admin-orders-manager.tsx`.
- Replace hard-coded palette classes with semantic tokens everywhere.
- Redis client made provider-neutral: Upstash REST in production, ioredis
  locally, in-memory fallback when absent (rate limits must still apply).

## 5. Quality Gates (every phase)

1. `npm run typecheck`, `npm run lint`, `npm run test`, production build.
2. Playwright flows: browse, search, filter, PDP, add to bag, coupon, guest
   checkout, track order, login/register/OTP, wishlist; admin product CRUD,
   inventory, order status, offers.
3. Viewports 360 / 390 / 768 / 1024 / 1440; Chromium, WebKit, Firefox;
   light + dark.
4. axe: zero serious/critical; keyboard-only pass.
5. Screenshot review of every page × viewport.

Performance budget (mobile Lighthouse): LCP < 2.5s, CLS < 0.05, INP < 200ms,
first-load JS < 170KB per route.

## 6. Security

- Headers: CSP with nonce (via middleware), HSTS, `X-Frame-Options`/
  `frame-ancestors`, `Referrer-Policy`, `Permissions-Policy`,
  `X-Content-Type-Options`.
- Zod on every route input; rate limits on auth, cart, orders, coupons,
  contact, newsletter, AI chat.
- Server-side authz on every `/api/admin/*` route and admin page.
- Prices, stock, discounts computed server-side only.
- Webhook signature verification + idempotency.
- Upload validation (MIME sniff, size).
- No secrets in client bundles; `npm audit` clean (high/critical).

## 7. Data

- Keep schema. Add indexes only where measured queries need them
  (additive migrations).
- Verify order creation + stock reservation under concurrent checkouts
  (integration test).

## 8. Launch (free tiers)

| Concern | Service |
| --- | --- |
| Hosting | Cloudflare Workers free via `@opennextjs/cloudflare` (fallback: Netlify free) |
| DB | Neon Postgres free |
| Cache / rate limit | Upstash Redis free |
| Images | Cloudinary free |
| Email | Brevo free |
| Errors | Sentry free |
| Analytics | Cloudflare Web Analytics |

Risk: Workers free = ~10ms CPU/request and 3MB compressed bundle. Feasibility
spike runs in Phase 1; if it fails, switch to Netlify free and report.

Deliverables: `docs/DEPLOY.md` checklist and `.env.example` documentation.

## 9. Phases & commits

1. Design system + hosting spike
2. Storefront (shell → home → shop → PDP → cart → checkout → account → content)
3. Admin
4. QA hardening (security, perf, a11y, cross-device)
5. Launch config + docs

One or more commits per phase; each phase independently revertible.
