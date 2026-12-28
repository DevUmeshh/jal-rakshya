# Jal-Rakshya Audit V2 (Phase 0 — Live & Codebase Baseline)

**Date:** 2026-12-28  
**Audited commit:** `c809f14` (`main` — live deployed from `main` latest)  
**Live URL:** https://jalrakshya.vercel.app (deployment `dpl_5yQ2RmnzuUq3T92L6NEupD7eDNgy`, Vercel project `umesh-jadhavs-projects-7ff13ea6/jalrakshya`)  
**GitHub:** https://github.com/DevUmeshh/jal-rakshya  
**Dataset:** `data/raw/new_nsk_gwater.csv` — 314 Nashik district stations, 1 real row per station (2016–2021).

---

## 1. Baseline Verification Results

| Check | Result | Notes |
|---|---|---|
| `backend` `tsc --noEmit` | **PASS** | 0 errors |
| `backend` `vitest run` | **PASS** | 9/9 tests passed |
| `frontend` `tsc --noEmit` | **PASS** | 0 errors |
| `frontend` `eslint src` | **PASS** | 0 errors, 0 warnings |
| Live console errors (`1280px`, `768px`, `375px`) | **PASS** | 0 errors |
| Live page errors | **PASS** | 0 errors |
| Live failed local requests (`>=400`) | **PASS** | 0 failed |
| Horizontal overflow (all 9 routes × 3 viewports) | **PASS** | 0 overflow at `1280`, `768`, `375` px |
| Unlabelled form inputs (all 9 routes) | **PASS** | 0 unlabelled inputs |
| Prior Lighthouse Mobile baseline | **Perf 76 / A11y 100 / BP 96 / SEO 92** | `LCP 4.0s`, `TBT 360ms`, eager Leaflet SVG markers & Google Fonts |

---

## 2. Before Screenshots (Live `https://jalrakshya.vercel.app`)

- Desktop Home (`1280×800`): [`docs/screenshots/before-v2/home-desktop.png`](screenshots/before-v2/home-desktop.png)
- Desktop Home Dark (`1280×800`): [`docs/screenshots/before-v2/home-desktop-dark.png`](screenshots/before-v2/home-desktop-dark.png)
- Tablet Home (`768×1024`): [`docs/screenshots/before-v2/home-tablet.png`](screenshots/before-v2/home-tablet.png)
- Mobile Home (`375×812`): [`docs/screenshots/before-v2/home-mobile.png`](screenshots/before-v2/home-mobile.png)
- Desktop Village (`1280×800`): [`docs/screenshots/before-v2/village-Abhona-desktop.png`](screenshots/before-v2/village-Abhona-desktop.png)
- Mobile Village (`375×812`): [`docs/screenshots/before-v2/village-Abhona-mobile.png`](screenshots/before-v2/village-Abhona-mobile.png)

---

## 3. Issues & Opportunities Found

| ID | Priority | Category | Finding | Evidence | Planned Phase |
|---|---|---|---|---|---|
| **V2-01** | **HIGH** | Security / Auth | `/auth/login` and `/auth/register` have no dedicated brute-force rate limiter beyond global 300/15min; `setAuthCookies` only sets `Secure` when `VERCEL` env is present (not generic production HTTPS). | `backend/src/routes/authRoutes.ts`, `backend/src/middleware/auth.ts` | Phase 2 |
| **V2-02** | **HIGH** | Correctness / API | `GET /api/v1/reports?status=invalid` silently drops invalid status filter instead of returning `400`; `PATCH /reports/:id/review` doesn't record `previousStatus` in audit log; `POST /reports` allows partial coords (lat without lng); `POST /admin/import-csv` skips empty-file check before logging `0 invalid row(s)` and stores unsanitized `originalname`. | `backend/src/routes/reportRoutes.ts`, `backend/src/routes/adminRoutes.ts` | Phase 2 |
| **V2-03** | **HIGH** | Broken UX Flow | On `/login`, submit button stays enabled (`loginDisabled: false`) when PostgreSQL is not configured, guaranteeing a `503 DATABASE_REQUIRED` error on click. | Live probe + `frontend/src/pages/LoginPage.tsx` | Phase 2 |
| **V2-04** | **HIGH** | i18n / Accessibility | Hindi and Marathi modes leak English strings across the site: Home table headers (`Station`, `Status`), empty filter text, Priority table headers/sort/pagination/reasons, Compare diffs (`better`/`worse`/`same`), Calculator material labels/units/assumptions, Data & Method labels, Reports/Officer/Login/404 pages, Footer, and Map tooltip. | Live probe found `englishLeaksHi: ["Station", "Status"]` on Home | Phase 4 |
| **V2-05** | **MEDIUM** | Mobile UX | On `375px` mobile Home, the "Stations requiring attention" table clips the `STATUS` badge (`Critical`) off-screen in horizontal scroll without mobile summary cards. | `docs/screenshots/before-v2/home-mobile.png` | Phase 4 |
| **V2-06** | **MEDIUM** | Product / Onboarding | First-time visitors lack a crisp 3–4 step guide explaining how to use Jal-Rakshya (`Find -> Check status & reason -> Act -> Report/Export`), and Home lacks a proportional distribution bar and map legend. | `docs/screenshots/before-v2/home-desktop.png` | Phase 4 |
| **V2-07** | **MEDIUM** | Data Visualisation | `ComparePage` and `DataMethodPage` charts lack explicit axis unit labels/legends and plain-language takeaways. `VillagePage` hides `agriculturalUsage`, `industrialUsage`, `householdUsage` inside a single small table note. | `ComparePage.tsx`, `DataMethodPage.tsx`, `VillagePage.tsx` | Phase 4 & 5 |
| **V2-08** | **MEDIUM** | Performance / Lighthouse | Lighthouse mobile Perf is `76`: Leaflet renders 314 DOM SVG circle markers instead of canvas (`preferCanvas`), vendor chunks aren't split cleanly, Google Fonts stylesheet blocks render, and Home map area collapses during load (CLS). | `frontend/index.html`, `frontend/vite.config.ts`, `StationMap.tsx` | Phase 6 |
| **V2-09** | **MEDIUM** | SEO & Screen Readers | All 9 routes share the exact same `<title>`; missing OpenGraph/Twitter meta tags and canonical hint. | Live probe across all 9 routes | Phase 6 |
| **V2-10** | **LOW** | Accessibility / Touch | Mobile language switcher and inline table links are under 32px height (`smallTargets` count 20–56). | Live probe (`audit_v2_before.js`) | Phase 3 & 6 |
| **V2-11** | **EXTERNAL** | Environment | `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` are not configured in Vercel (`503 DATABASE_REQUIRED` on auth/reports/officer/admin). Intentionally NOT weakened or mocked. | Vercel env check | Documented |
| **V2-12** | **EXTERNAL** | Dataset | `data/raw/new_nsk_gwater.csv` has 1 real row per station (2016–2021). Multi-year trends/forecasts remain honestly disabled. | `/api/v1/meta` | Documented |

---

## 4. Security Notes
- Helmet CSP, HSTS, `nosniff`, `SAMEORIGIN`, CORS allow-list scoped to `/api`, `X-Request-Id`, `express-rate-limit` (300/15m), Zod bounds rejecting `-999`, parameterized Prisma schema, bcryptjs cost 12, double-submit CSRF cookie + header, timing-safe token comparisons (`adminAuth.ts`, `auth.ts`), CSV formula-injection escaping on export are all active.
- Fixing **V2-01** & **V2-02** closes the remaining defense-in-depth gaps without touching any secrets or weakening auth/CSRF/RBAC.
