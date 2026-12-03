# THE 87TH CLUB — Storefront

Full-stack streetwear storefront: Stüssy-minimal home, Palace-style catalogue and PDP, Corteiz-style closed-store releases.
Next.js 16 · React 19 · TypeScript · Tailwind 4 · Lucide · SQLite (persistent) · Shopify checkout.

```bash
cp .env.example .env.local      # set ADMIN_EMAIL / ADMIN_PASSWORD at minimum
npm install
npm run build && npm start      # http://localhost:3000  ·  admin at /admin
```

## Brand
- Logos: the original supplied SVGs in `public/brand/`, rendered unmodified (`src/components/Logo.tsx`).
- Tokens (`src/app/globals.css`) from the Canva *87th Club Brand Kit Vol. 01*: Deep Black `#0A0A0A`, Signal Red `#E31B23` (accent only — "one red thread"), Off White `#F5F5F2`, White, Club Sand `#E8C68E`.
- Type: **Poppins** (self-hosted, OFL) for UI/body. **Helvetica Neue Condensed** for display — used when installed locally; otherwise falls back to Archivo at condensed width (self-hosted, OFL). To ship the licensed face, add its `@font-face` in `globals.css`.

## How it works
| Area | Where |
|---|---|
| Store open/closed (server-side source of truth) | `src/lib/drops.ts` → `getStoreState()`; every shopping route is gated in `src/app/(store)/layout.tsx` |
| Drops: DRAFT → UPCOMING → LIVE → ENDED/CLOSED → ARCHIVED | `src/lib/drops.ts` (`syncDrops()` persists due transitions on each request) |
| Countdown / world clocks (display only; opening re-validated by server) | `src/components/Countdown.tsx`, `CityClocks.tsx`, `src/lib/tz.ts` (IANA zones, DST-correct) |
| Catalogue, filters, facets, visibility | `src/lib/products.ts` |
| Spreadsheet import (all tabs, idempotent, report) | `src/lib/importer.ts`, `src/lib/google.ts`, admin `/admin/import`, CLI `npm run import:catalogue` |
| Cart + stock validation | `src/lib/cart.ts`, `/api/cart` |
| Checkout (Shopify hosted) / product sync / order webhooks | `src/lib/shopify.ts`, `/api/checkout`, `/api/webhooks/shopify` |
| Admin (server-side auth, scrypt + DB sessions) | `src/app/admin/**`, `src/lib/auth.ts` |

Store modes (Admin → Store settings): **Scheduled** opens only while a drop is live; **Open**; **Closed**. Admins always see the store (preview banner) and can preview a drop's closed page or its live store before release. Optional access code (hashed, rate-limited).

## Catalogue import
The import never invents data: missing price/sizes/stock/images/brand are **flagged for review**; products without a price, a photo, or in a currency other than the store currency are imported as **drafts**. Stock is only set when the sheet states it unambiguously (single variant, or per-size like `S:2, M:1`). Re-running updates matched products (SKU, else brand+name+colour) without duplicates.

Sources: upload `.xlsx`/`.csv` (Google Sheets → File → Download → .xlsx keeps every tab, hyperlinks and embedded images), or fetch directly with `GOOGLE_SERVICE_ACCOUNT_JSON` after sharing the sheet with the service-account email.

## Shopify
Set `SHOPIFY_*` env vars (see `.env.example`), then **Sync to Shopify** per product (creates/updates the product, variants, stock and photos via `productSet`). Checkout creates a Storefront cart and redirects to Shopify's hosted checkout. Orders are recorded only from HMAC-verified `orders/*` webhooks, which also decrement local stock exactly once. Without credentials, checkout returns an explicit "not connected — no payment taken" error.

## Tests
`tests/e2e.mjs` (Playwright) drives the full flow against a server started with a **throwaway** `DATA_DIR` and the test-only fixture from `tests/make-fixture.mjs`: gating, admin auth, import ×2, scheduled drop auto-open/close/archive, access code, time zones, 6/4/3/2-column grid, filters/sort/search, PDP sizes, cart stock validation, checkout refusal, signed webhook idempotency, mobile overflow.

## Deploy
Any Node host with a persistent disk for `DATA_DIR` (SQLite + uploaded media), e.g. Render/Fly/Railway/VPS. Not suitable for serverless file systems without moving data to Postgres/Supabase.
