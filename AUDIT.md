# Jal-Rakshya Full Technical & QA Audit

**Date:** 2026-12-27  
**Auditor:** Senior QA Engineer & Full-Stack Developer  
**Target:** `https://jalrakshya.vercel.app` (`DevUmeshh/jal-rakshya`, branch `feat/portfolio-v3` @ `360a797`)

---

## 1. Feature & Surface Inventory

### Frontend Pages (`frontend/src/pages/`)
| Route | Component | Controls / Forms / Intended Features |
|---|---|---|
| `/` | `HomePage.tsx` | Village search input + dropdown + submit, "Use my location" GPS lookup, dataset notice link, status counts strip (`314 / 36 / 225 / 53`), status filter buttons (`All / Critical / Warning / Safe`), Leaflet `StationMap` with clickable markers, top-10 priority preview table, official portal links |
| `/village/:name` | `VillagePage.tsx` | Back link, Compare & Rainwater Calc links, status badge + weighted score, plain-language summary, reason summary, 3 numbered practical actions, focused Leaflet map, measurements table, honest trends/forecasts gate, nearest 3 neighbouring stations |
| `/priority` | `PriorityPage.tsx` | Search, Status filter, Scarcity filter, Min depletion input, Sort dropdown, Reset filters, Export CSV button (formula-injection safe), paginated ranked table |
| `/compare` | `ComparePage.tsx` | Station dropdown (URL synced `?station=`), Recharts bar chart (station vs district average vs nearby), comparison table with better/worse diffs, nearby stations table |
| `/calculator` | `CalculatorPage.tsx` | Station rainfall prefill dropdown, roof area + unit (`m²`/`sq ft`), roof material runoff coeff, rainfall input, efficiency %, household size, daily per-capita need, estimated output table, visible formula & assumptions |
| `/reports` | `ReportsPage.tsx` | Citizen well water-level report form (village, depth, date, notes) and "My submitted reports" status table (requires DB + auth) |
| `/officer` | `OfficerPage.tsx` | Officer/admin report review queue (`Approve` / `Reject` + note), admin CSV import with row errors, admin audit log table (requires DB + role) |
| `/login` | `LoginPage.tsx` | Sign in / Register toggle, name/email/password form (requires DB + `JWT_SECRET`) |
| `/data-method` | `DataMethodPage.tsx` | Dataset stats strip, Recharts year distribution chart, score weights & status bands table, limitations list, official links, OpenAPI docs links |
| `*` | `NotFoundPage.tsx` | 404 screen with link back to `/` |

### Navbar (`frontend/src/components/Navbar.tsx`)
- Skip-to-content link, brand home link, desktop links (`Stations & Map`, `Priority Table`, `Compare`, `Rainwater Calc`, `Reports`, `Officer` for staff, `Data & Method`), language switcher (`EN | हिं | मरा`), light/dark toggle, `Sign in` / `Sign out`, mobile menu drawer.

### API Routes (`backend/src/routes/` mounted under `/api/v1`)
- `GET /health`, `GET /meta`, `GET /resources/official`, `GET /openapi.json`, `GET /docs`
- `GET /locations`, `GET /locations/nearby`, `GET /locations/:name`
- `GET /water/overview/all`, `GET /water/stats/district`, `GET /water/district-alerts`, `GET /water/rankings`, `GET /water/priority`, `GET /water/compare`, `GET /water/search-suggestions`, `GET /water/:location`, `GET /water/:location/latest`, `GET /water/:location/alerts`, `GET /water/:location/predictions`, `GET /water/:location/summary`, `GET /water/:location/yearly-changes`
- `POST /upload/csv` (token-gated read-only fallback)
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `POST /reports`, `GET /reports/mine`, `GET /reports`, `PATCH /reports/:id/review`
- `GET /admin/audit-logs`, `GET /admin/uploads`, `POST /admin/import-csv`

---

## 2. Known Legacy Problems Check
| Legacy Bug | Status in Current Codebase | Evidence |
|---|---|---|
| `generateMultiYearData` fake history | **Not present** | `0` matches; `/api/v1/health` reports `loadedRecords: 314` (1 real row per station). |
| Generated "government updates" | **Not present** | `/api/v1/water/district-gov-updates` returns `404`; verified official links served via `/api/v1/resources/official`. |
| Unprotected CSV upload accepting `-999` | **Fixed** | Live `POST /api/v1/upload/csv` returns `503 UPLOAD_DISABLED`; Vitest confirms `401` on bad token and `400` rejecting `-999` via Zod. |
| District stats vs alerts count mismatch | **Fixed** | Shared `shared/thresholds.ts`; live both report `Safe: 36 / Warning: 225 / Critical: 53 / Total: 314`. |
| Fake 2s loading & "AI" / "real-time" claims | **Not present** | `0` matches in `backend/src`, `frontend/src`, `shared`, `api`. |

---

## 3. Baseline Audit Results (Step 2)
- `backend` `tsc --noEmit`: **0 errors**
- `backend` `vitest run`: **9/9 passed**
- `frontend` `tsc --noEmit`: **0 errors**
- `frontend` `eslint src`: **0 errors, 0 warnings**
- `frontend` `prettier --check`: **11 files unformatted**
- `backend` `npm audit`: **13 vulnerabilities** (3 moderate, 9 high, 1 critical)
- `frontend` `npm audit`: **20 vulnerabilities** (1 low, 8 moderate, 10 high, 1 critical)
- Live API fuzz (40 cases): **40/40 matched expected status**; security headers confirmed (`CSP`, `nosniff`, `SAMEORIGIN`, `HSTS`, `X-Request-Id`, `RateLimit-Limit: 300`).
- Live Chrome QA (desktop `1280×800` & mobile `360×800`): **0 console errors, 0 page errors, 0 overflow**.
- Live Lighthouse Mobile: **Performance `76`**, **Accessibility `100`**, **Best Practices `96`**, **SEO `92`** (`LCP 4.0s`, `TBT 360ms`, `unused-javascript 50 KiB`).

---

## 4. Problems Found & Fix Plan

| ID | Severity | Problem | How to Reproduce | Root Cause | Fix Plan |
|---|---|---|---|---|---|
| **AUD-01** | **HIGH** | 20 npm audit vulnerabilities in `frontend/` (`axios` prototype pollution/SSRF, `react-router-dom` / `@remix-run/router` open redirect, `terser`) | `cd frontend && npm audit` | Outdated package versions in `package-lock.json` | Run `npm audit fix` (non-breaking), retest build + typecheck + lint |
| **AUD-02** | **HIGH** | 13 npm audit vulnerabilities in `backend/` (`body-parser`, `morgan`, `path-to-regexp`, `semver`, plus `prisma@6` CLI transitives `deepmerge-ts` & `effect`) | `cd backend && npm audit` | Outdated transitive versions in `package-lock.json` | Run `npm audit fix` (without `--force`) for runtime fixes; document remaining `prisma@6` CLI-only advisories honestly |
| **AUD-03** | **MEDIUM** | `compare?nearbyLimit=-10` / `abc` and `predictions?years=-5` / `abc` silently fall back instead of rejecting bad query params | Call `GET /api/v1/water/compare?location=Abhona&nearbyLimit=abc` | Used `Number(...) \|\| default` instead of Zod | Validate both with Zod schemas (`400 INVALID_QUERY`) + add Vitest assertions |
| **AUD-04** | **MEDIUM** | `POST /api/v1/reports` allows unrealistic future dates (`2099-01-01`) | Submit `observedDate: "2099-01-01"` | Only checked `!Number.isNaN(Date.parse(s))` | Enforce range `1950-01-01` through tomorrow UTC in Zod schema |
| **AUD-05** | **MEDIUM** | `Navbar` (`Reports`, `Officer`, `Sign in`, `Sign out`) and `HomePage` (`Showing X of Y`) stay English in Hindi/Marathi mode | Click `हिं` or `मरा` | Missing translation keys | Add EN/HI/MR strings in `translations.ts` and consume them |
| **AUD-06** | **MEDIUM** | Empty or non-matching submit on `HomePage` search form gives zero feedback | Click `View record` with empty input or `zzzz` | `handleSearchSubmit` returned silently | Show accessible inline message (`role="status"`) |
| **AUD-07** | **MEDIUM** | `CalculatorPage` displays negative values inside the Formula & Assumptions text if user enters `-50` area | Enter `-50` in `#rwh-area` | Derived display used unclamped `area` / `rainfallMm` | Clamp calculation inputs (`area >= 0`, `rainfall >= 0`, `efficiency 10..100`) and show inline note when clamped |
| **AUD-08** | **MEDIUM** | `OfficerPage` CSV upload error drops row-level `report.errors` from server response | Upload invalid CSV to `/api/v1/admin/import-csv` | Interceptor throws `new Error(message)` without attaching `response.data.report` | Attach `report` on Axios error object and render row-level error table in `OfficerPage.tsx` |
| **AUD-09** | **LOW** | 11 frontend files fail Prettier check | `cd frontend && npx prettier --check "src/**/*.{ts,tsx}"` | Unformatted edits | Run Prettier `--write` and add `format:check` script |
| **AUD-10** | **LOW** | Missing `robots.txt` and inline SVG favicon; Lighthouse SEO/Performance polish | Check `/robots.txt` and Lighthouse report (`Performance 76`) | No static `public/robots.txt` or favicon declared | Add `frontend/public/robots.txt`, SVG favicon in `index.html`, and defer Leaflet CSS/chunk cleanly |
| **AUD-11** | **OPEN (External)** | Auth, citizen reports, officer queue, and admin CSV import return `503 DATABASE_REQUIRED` on live Vercel | Open `/reports` or call `/api/v1/auth/register` | No `DATABASE_URL`, `DIRECT_URL`, or `JWT_SECRET` set in Vercel env vars | User must create free Neon Postgres DB and configure env vars, then run `prisma migrate deploy`, `db:seed`, `db:admin` |
| **AUD-12** | **OPEN (Data)** | `new_nsk_gwater.csv` has only 1 real row per station (`2016–2021`) | Check `/api/v1/meta` | No multi-year India-WRIS / CGWB files supplied | Trends/forecasts remain honestly disabled until real multi-year data is imported |
| **AUD-13** | **OPEN (Process)** | `gh` CLI unavailable on local machine for automated PR creation | `Get-Command gh` returns empty | Local tool not installed | Push branch & update `main`, record manual PR/merge steps |

---

## 5. Post-Fix Verification Status (Step 5)

| ID | Status | Evidence |
|---|---|---|
| **AUD-01** | **PARTIALLY FIXED** | `frontend` `npm audit fix`: **20 → 2** vulnerabilities (removed ALL `axios` critical/high CVEs & `terser`). Only `react-router-dom` v6→v7 breaking major remains. |
| **AUD-02** | **PARTIALLY FIXED** | `backend` `npm audit fix` + `express@^4`: **13 → 4** vulnerabilities (removed `critical`, `body-parser`, `morgan`, `path-to-regexp`, `semver`, `qs`). Only `prisma@6` CLI transitives (`deepmerge-ts`, `effect`; fix requires breaking `prisma@8`) remain. |
| **AUD-03** | **FIXED** | Zod schemas added for `compareQuerySchema` (`nearbyLimit` 1..10) & `predictionsQuerySchema` (`years` 1..5); Vitest verifies `400` on `-5`, `abc`, `99`. |
| **AUD-04** | **FIXED** | `reportRoutes.ts` enforces `observedDate` between `1950-01-01` and tomorrow UTC. |
| **AUD-05** | **FIXED** | Added EN/HI/MR keys for `Reports`, `Officer`, `Sign in`, `Sign out`, `Showing X of Y`, and search feedback messages in `translations.ts`, `Navbar.tsx`, `HomePage.tsx`. |
| **AUD-06** | **FIXED** | Empty or unmatched submit on `HomePage` now renders accessible `role="status"` feedback. |
| **AUD-07** | **FIXED** | `CalculatorPage` clamps negative/out-of-range inputs in both calculation and displayed formula and notes when clamped. |
| **AUD-08** | **FIXED** | `frontend/src/lib/api.ts` preserves `report` on Axios errors; `OfficerPage` renders row-level CSV rejection list. |
| **AUD-09** | **FIXED** | Ran Prettier `--write` on all 11 files; added `format:check` script; `prettier --check` now passes. |
| **AUD-10** | **FIXED (partial perf)** | Added `frontend/public/robots.txt` and inline SVG favicon in `index.html`. Lighthouse mobile performance remains `76` due to eager Leaflet/OpenStreetMap tiles & Google Fonts on initial paint. |
| **AUD-11** | **OPEN (External)** | Requires user to provision free Neon PostgreSQL and add `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` in Vercel env vars. |
| **AUD-12** | **OPEN (Data)** | Requires user-supplied real multi-year India-WRIS / CGWB CSV files to unlock trends/forecasts. |
| **AUD-13** | **OPEN (Tooling)** | `gh` CLI not installed; pushed `feat/audit-fixes` and fast-forwarded `main` cleanly. |
