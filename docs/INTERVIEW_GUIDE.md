# Jal-Rakshya Interview Guide

## Architecture Summary
- **Monorepo-style layout:** `shared/thresholds.ts`, `backend/` (strict TypeScript Express + Prisma + Zod + Vitest), `frontend/` (strict TypeScript React 18 + Vite + Tailwind + React Query + Leaflet + Recharts), `api/index.js` (Vercel serverless entry), `data/raw/`, and `docs/`.
- **Single source of truth:** `shared/thresholds.ts` defines weights, status bands (`Safe >= 70`, `Warning 40–69`, `Critical < 40`), alert thresholds, validation bounds, and Haversine distance.
- **API:** Versioned under `/api/v1` with consistent error envelopes (`{ success: false, message, error: { code, message, details? }, requestId }`), `helmet`, `/api`-scoped CORS, rate limiting, and OpenAPI 3.1 docs.
- **Security:** `bcryptjs` (12 salt rounds), httpOnly `SameSite=Lax` JWT session cookie, double-submit CSRF cookie + `X-CSRF-Token` header, strict RBAC (`citizen`, `officer`, `admin`), Zod row validation rejecting invalid readings like `-999`, CSV export formula-injection protection.

## Key Files
- `shared/thresholds.ts` — Shared scoring, thresholds, priority reasons, and Haversine distance.
- `backend/prisma/schema.prisma` — Normalized Postgres schema (`User`, `Location`, `WaterReading`, `CitizenReport`, `UploadBatch`, `AuditLog`).
- `backend/src/middleware/auth.ts` — Cookie JWT auth, `requireRole`, `verifyCsrf`, and `requireDatabase`.
- `backend/src/routes/adminRoutes.ts` — Transactional CSV import with row-level errors and `AuditLog`.
- `backend/src/app.ts` — Express assembly with `helmet` CSP, `/api`-scoped CORS, rate limit, `/api/v1`.
- `frontend/src/lib/api.ts` — Typed Axios client sending `withCredentials` and `X-CSRF-Token`.
- `frontend/src/pages/HomePage.tsx` — Search/GPS-first map with status filters and priority table preview.

## Design Decisions
1. **Why calm public-service UI?** Citizens and district officers need readability, low cognitive load, and trust — not glowing cards or decorative animations. Deep river blue (`#1B4965`) on warm off-white (`#FAF9F6`) with `IBM Plex Sans` + `Noto Sans Devanagari` maximizes legibility in English, Hindi, and Marathi.
2. **Why red/amber/green ONLY with text labels?** Color-blind accessibility (WCAG): never communicate status solely through hue.
3. **Why delete `generateMultiYearData` and fake gov updates?** Invented history and impersonated government text destroy engineering integrity. Honest "not enough data" gates beat fake charts.
4. **Why Neon PostgreSQL + Prisma instead of saving CSVs on Vercel?** Vercel serverless disks are ephemeral; writes vanish across cold starts. Prisma gives typed queries, versioned SQL migrations, and transactional CSV imports.
5. **Why React Query?** Deduplicates fetches, manages loading/error/retry states cleanly, and invalidates lists after report submission or officer approval.

## 25 Likely Interview Questions & Answers

1. **What problem does Jal-Rakshya solve?** Helps Nashik citizens inspect nearby groundwater snapshot status with 3 practical actions, lets them submit well depth reports for officer verification, and helps officers prioritize stressed stations.
2. **How do you guarantee counts match across every screen?** Every endpoint imports `calculateWaterScore` and `getStatus` from `shared/thresholds.ts`; a Vitest assertion verifies `stats/district`, `district-alerts`, and `priority` return identical counts (`36 / 225 / 53 = 314`).
3. **Why was Abhona marked Warning with zero threshold flags?** Its weighted composite score (`64/100`) fell below the `70` Safe threshold. Our `reasonSummary` explains that explicitly instead of claiming everything is safe.
4. **Why did you switch from Create React App to Vite?** CRA is unmaintained and slow; Vite uses native ESM in dev and Rollup with route-level code splitting (`index` bundle shrank from `1,372 kB` to `230 kB`).
5. **Why remove `chart.js` and `framer-motion`?** Avoid shipping two chart libraries and decorative animation JS, keeping the bundle small and interactions calm.
6. **How does the Vercel deployment work?** `vercel.json` builds `backend/` (`prisma generate && tsc`) and `frontend/` (`vite build`), bundles `backend/dist/**` + `data/raw/new_nsk_gwater.csv` into `api/index.js`, rewrites `/api/*` to `/api`, and serves `/index.html` for all SPA routes.
7. **How does SPA refresh work on `/village/Abhona`?** The catch-all rewrite in `vercel.json` (and Express in local prod mode) serves `index.html`, letting React Router resolve the route.
8. **What happens if a CSV has a groundwater depth of `-999`?** Zod rejects the row (`Groundwater Level (m) must be >= 0`). Because `admin/import-csv` wraps writes in a Prisma `$transaction` and only commits when `rejected.length === 0`, nothing partial is saved and an `AuditLog` entry records the failed import.
9. **How do you prevent SQL injection?** Prisma uses parameterized prepared statements by default.
10. **How do you prevent CSV formula injection on export?** `escapeCsvCell` prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote `'`.
11. **How does authentication work?** Passwords are hashed with `bcryptjs` (cost 12). Login signs a 2-hour JWT stored in an `httpOnly`, `SameSite=Lax` (`Secure` on Vercel HTTPS) cookie so XSS scripts cannot read it.
12. **How do you protect against CSRF when using cookies?** Double-submit cookie pattern: login issues a readable `jr_csrf` cookie, Axios sends it in `X-CSRF-Token`, and `verifyCsrf` compares them using `crypto.timingSafeEqual`.
13. **How are roles enforced?** `requireRole('officer', 'admin')` guards report review queues; `requireRole('admin')` guards CSV import and audit logs. Self-registration always assigns `citizen`.
14. **Why `directUrl` alongside `DATABASE_URL` in Prisma?** Neon's pooled PgBouncer endpoint handles runtime serverless queries efficiently, while `prisma migrate` needs a direct unpooled session connection.
15. **What does the app do when `DATABASE_URL` is not configured?** Public snapshot endpoints stay online in read-only CSV mode; auth, report, and admin endpoints return an explicit `503 DATABASE_REQUIRED` — never fake persistence.
16. **How do you find the nearest station to GPS coordinates?** Haversine great-circle distance in `shared/thresholds.ts` computes spherical distance in km between `(lat, lng)` and every station.
17. **How does the rainwater harvesting calculator work?** `Harvest (L) = Area (m²) × Rainfall (mm) × Runoff Coeff × Efficiency`, with every assumption displayed openly and labelled `Estimate`.
18. **Why hide forecasting on current Nashik stations?** Each station in `new_nsk_gwater.csv` has only 1 real recorded year. Linear regression requires `>= 3` real years (`>= 2` for YoY change) — enforced by the backend and covered by unit tests.
19. **What bug did real-browser QA catch?** Applying CORS globally returned `403` on same-origin Vite CSS/JS module assets in Chrome, and default Helmet CSP blocked OpenStreetMap tiles. Scoping CORS to `/api`, allowing same-origin `Host`, and whitelisting tile hosts fixed both.
20. **How did you avoid unnecessary React re-renders?** ESLint `react-hooks/set-state-in-effect` flagged two effects setting state synchronously; replacing them with derived state fixed both cleanly.
21. **How is the API documented?** OpenAPI 3.1 JSON at `/api/v1/openapi.json` and a zero-dependency HTML reference at `/api/v1/docs`.
22. **How do you handle errors consistently?** `AppError` + `errorHandler` return `{ success: false, message, error: { code, message, details? }, requestId }`, hiding stack traces in production.
23. **How do you test the app?** Vitest + Supertest for backend logic/API/security/validation; Playwright E2E tests (`frontend/e2e/app.spec.ts`) on desktop (`1280×800`) and mobile (`360×800`); GitHub Actions CI runs `typecheck`, `lint`, `build`, and `test`.
24. **What are the current limitations?** Single-year-per-station CSV (no multi-year forecasts yet), live Neon DB env vars not yet provisioned on Vercel, native-speaker review needed for Hindi/Marathi strings, and no object-storage photo upload on citizen reports yet.
25. **What would you add next with more time?** Provision Neon Postgres + Redis rate limiting, import audited multi-year India-WRIS/CGWB data, build time-based forecast backtesting with MAE against seasonal baselines, add S3/R2 signed photo uploads on citizen reports, and integrate Sentry + Pino logging.
