# Elaris — Production Deployment Guide (Free-Tier Stack)

This guide deploys **Elaris** on **Netlify Free** (`netlify.toml` + `@netlify/plugin-nextjs`) using free-tier managed services, selected after the hosting spike documented in [2026-12-17-hosting-spike.md](superpowers/notes/2026-12-17-hosting-spike.md).

## 1. Free-Tier Service Stack

| Layer | Provider (Free Tier) | Purpose |
| --- | --- | --- |
| App Hosting | **Netlify Free** | Next.js 16 SSR/ISR/API via AWS Lambda (`100 GB/mo` bandwidth) |
| Database | **Neon Postgres Free** | Serverless PostgreSQL (`DATABASE_URL` pooled, `DIRECT_URL` unpooled for migrations) |
| Cache / Rate Limit | **Upstash Redis Free** | Distributed rate limiting & hot catalog cache (`REDIS_URL`) |
| Media CDN | **Cloudinary Free** | Product photography uploads & optimized delivery |
| Email / OTP | **Brevo Free** | Transactional order confirmations & OTP delivery via REST API |
| Error Monitoring | **Sentry Free** | Server & browser errors routed via `/monitoring` tunnel |
| Analytics | **Cloudflare Web Analytics** | Lightweight privacy-friendly pageview/Web Vitals tracking |

## 2. Security Audit Status

The pre-launch dependency upgrade has been completed (`next@16.5.3`, `better-auth@1.7.32`, `zod@4.6.7`, `prisma@7.10.1`, `@prisma/client@7.10.1`, `@prisma/adapter-pg@7.10.1`, `@sentry/nextjs@11.29.0`, `vitest@4.1.12`, plus `npm audit fix`).
- `npm audit --omit=dev`: **0 critical, 0 moderate, 0 low** (only 4 transitive build-CLI advisories remain inside `prisma@7.10.1`: `effect` and `mysql2`, which are not used by the PostgreSQL runtime; plan a separate tested PR when ready to adopt `prisma@8`).
- Re-run `npm run typecheck && npm run lint && npm run test && npm run build && npm run test:e2e` after any future major upgrade.

## 3. Environment Setup (Netlify UI)

1. Connect the GitHub repository to Netlify.
2. Confirm build settings load from `netlify.toml`:
   - Deploy Previews / branches: `npx prisma generate && npx next build`
   - Production: `npx prisma generate && npx prisma migrate deploy && npx next build`
   - Publish directory: `.next`
   - Node version: `22`
3. Add every required variable from [`.env.example`](../.env.example) under **Site configuration → Environment variables**:
   - **Required immediately:** `DATABASE_URL` (append `?sslmode=verify-full`), `DIRECT_URL` (`?sslmode=verify-full`), `BETTER_AUTH_SECRET` (generate with `openssl rand -base64 32`), `BETTER_AUTH_URL` (`https://your-domain.com`), `NEXT_PUBLIC_APP_URL` (`https://your-domain.com`), `REDIS_URL`, `WEBHOOK_SECRET`.
   - **Recommended:** `CLOUDINARY_*`, `BREVO_API_KEY`, `EMAIL_FROM`, `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `STORE_CONTACT_EMAIL`, `STORE_CONTACT_PHONE`.
   - **Payments:** Keep `PAYMENT_COD_ENABLED="true"` and set `SSLCOMMERZ_IS_SANDBOX="false"` / `BKASH_IS_SANDBOX="false"` only after merchant approval.
   - **Production safety:** Ensure `ENABLE_STYLEGUIDE="0"`.

> **TLS note:** Prisma / `pg-connection-string` warns when `sslmode=require` is used without `verify-full`. Explicitly use `?sslmode=verify-full` on Neon connection strings for forward compatibility.

## 4. Initial Database Migration & Admin Seed

Run once from a trusted operator terminal against production (or inspect Netlify's first production deploy log):

```bash
DATABASE_URL="..." DIRECT_URL="..." npx prisma migrate deploy
DATABASE_URL="..." SEED_ADMIN_EMAIL="owner@your-domain.com" SEED_ADMIN_PASSWORD="strong-unique-password" npm run db:seed
```

Do **not** leave `SEED_ADMIN_PASSWORD` in shell history or commit `.env` files. Change the seeded admin password immediately after first login under `/admin/settings?tab=security`.

## 5. Payment & Webhook Endpoints

Configure provider dashboards with HTTPS URLs pointing to your production domain:
- SSLCommerz IPN/Webhook: `https://your-domain.com/api/payments/webhook/sslcommerz`
- bKash Webhook: `https://your-domain.com/api/payments/webhook/bkash`
- Nagad Webhook: `https://your-domain.com/api/payments/webhook/nagad`
- Card Webhook: `https://your-domain.com/api/payments/webhook/card`

All webhook handlers verify shared/provider signatures and exact payment amounts before transitioning order state.

## 6. Post-Deploy Smoke Test Checklist

Replace `DOMAIN` with your live HTTPS origin:

```bash
DOMAIN="https://your-domain.com"

# 1. Health & readiness
curl -sf "$DOMAIN/api/health" | jq .

# 2. Styleguide disabled in production (must return 404)
curl -o /dev/null -s -w "styleguide=%{http_code}\n" "$DOMAIN/styleguide"

# 3. Admin API closed without session (must return 401)
curl -o /dev/null -s -w "admin_orders=%{http_code}\n" "$DOMAIN/api/admin/orders/bulk-status"

# 4. Security headers (CSP must not contain 'unsafe-eval')
curl -sI "$DOMAIN/" | grep -iE "content-security-policy|x-frame-options|strict-transport-security|x-content-type-options"

# 5. SEO endpoints
curl -o /dev/null -s -w "robots=%{http_code}\n" "$DOMAIN/robots.txt"
curl -o /dev/null -s -w "sitemap=%{http_code}\n" "$DOMAIN/sitemap.xml"
```

Manual browser checks:
1. Open `/` in Light and Dark mode on mobile (`360px`/`390px`) and desktop (`1440px`).
2. Browse `/shop`, filter, open a product page, verify images load from Cloudinary/Unsplash and JSON-LD contains no raw `<`.
3. Add to bag, update quantity, test coupon validation, place a **COD** test order, confirm redirect to `/checkout/success`, click **Copy** and **Track order**, and verify `/track/<ORDER>` displays your receipt in the same browser **and hides PII/print button** in an incognito window.
4. Sign in at `/admin` with your seeded admin account, verify Dark Mode toggle/inheritance, inspect the new test order, test invoice print preview (must stay crisp ink-on-paper light mode), then cancel/clean up the test order.
5. Check Sentry for zero unexpected runtime errors or CSP violations.

## 7. Rollback Procedure

- **App rollback:** In Netlify → **Deploys**, select the previous green production deploy and click **Publish deploy** (instant, zero rebuild).
- **Database migrations:** Prefer additive, backward-compatible Prisma migrations (expand-and-contract). If a migration must be reverted, restore a Neon point-in-time branch before rolling back the app.
- **Emergency toggle:** Disable online payment gateways via `/admin/settings?tab=payments` (leaves Cash on Delivery operational).
