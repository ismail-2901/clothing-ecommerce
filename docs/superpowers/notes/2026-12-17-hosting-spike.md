# Hosting Feasibility Spike — Cloudflare Workers Free vs Netlify Free

Date: 2026-12-17
Decision rule: Cloudflare Workers Free if compressed Worker size ≤ 3 MiB **and** no warm route > 50 ms locally; otherwise **Netlify Free**.

## Decision: **Netlify Free**

Cloudflare Workers Free is **not viable** for Elaris without dropping Prisma/Sentry or upgrading to Cloudflare Workers Paid. We proceed with **Netlify Free** (native Next.js OpenNext/Netlify runtime on AWS Lambda, commercial use allowed, 100 GB/month bandwidth, full Node/Prisma/Sentry compatibility).

## Measured Findings (throwaway branch `spike/cloudflare`, deleted)

1. **Peer-dependency incompatibility with Next.js 16.3.4:**
   - `npm i -D @opennextjs/cloudflare wrangler` failed with `ERESOLVE`: `@opennextjs/cloudflare@1.21.1` requires `peer next@">=15.5.31 <16 || >=16.5.2"`, rejecting `next@16.3.4`.
   - Required `--legacy-peer-deps` just to install.
2. **Build failure on Windows + traced Sentry symlink:**
   - `npx opennextjs-cloudflare build` built middleware (`handler.mjs` alone = **702.3 KB**) and assets (`28.92 MB` across 1,607 files), then crashed during server function packaging (`@opennextjs/aws/dist/build/copyTracedFiles.js:239`) with `EPERM: operation not permitted, symlink` for `@sentry/server-runtime-injection`.
3. **Server bundle exceeds the 3 MiB compressed Worker Free limit:**
   Even before OpenNext's esbuild bundling + unenv Node polyfills, the traced standalone server JS/WASM footprint is:

| Component | Files | Raw Size | Gzip Size |
| --- | --- | --- | --- |
| `.next/server` (routes + RSC chunks) | 625 | 11.58 MiB | **3.15 MiB** |
| `node_modules/next` (server runtime) | 927 | 9.73 MiB | **2.60 MiB** |
| `node_modules/.prisma` (query engine/WASM) | 4 | 4.64 MiB | **1.62 MiB** |
| `node_modules/@sentry` | 266 | 1.57 MiB | **0.37 MiB** |
| `node_modules/react-dom` | 11 | 1.25 MiB | **0.23 MiB** |
| `node_modules/pg` | 17 | 0.09 MiB | **0.03 MiB** |

   - `.next/server` alone (**3.15 MiB gzip**) plus Prisma (**1.62 MiB gzip**) and Next runtime (**2.60 MiB gzip**) puts the combined worker well above the **3 MiB gzip** ceiling on Cloudflare Workers Free, making `wrangler deploy` on Free impossible even on Linux CI.
4. **Local `wrangler dev` render timing:** Not reachable because `opennextjs-cloudflare build` failed at step 2; bundle-size and Next 16.3 peer-compat blockers independently trigger the Netlify Free fallback.

## Plan 5 Impact

- Plan 5 will target **Netlify Free** (`netlify.toml` + `@netlify/plugin-nextjs`), keeping Neon Postgres Free, Upstash Redis Free, Cloudinary Free, Brevo Free, Sentry Free, and Cloudflare Web Analytics Free (standalone script works on any host).
