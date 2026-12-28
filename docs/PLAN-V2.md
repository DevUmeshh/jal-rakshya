# Jal-Rakshya Plan V2 (Phase 1 — User Journeys, Sitemap & Task Checklist)

**Last updated:** 2026-12-28  
**Branch/Release Strategy:** One branch + PR + merge commit (`--no-ff`) per phase after lint, typecheck, tests, build, CI, and Vercel preview pass.

---

## 1. Real Users (from code, roles & data)

| User | Primary Goal | Key Pages | Auth Needed |
|---|---|---|---|
| **Citizen / Farmer** | Quickly check groundwater stress in their village, understand *why* in plain words, get 3 practical actions, size a rainwater tank, pin their village, or submit a well reading. | `/`, `/village/:name`, `/calculator`, `/compare`, `/reports` | Optional for browsing/tools; required only to submit persistent well reports (`/reports` requires DB). |
| **Field Officer** | Rank the worst villages across Nashik, see which thresholds fired (depth, depletion, rainfall, pH), share filtered views, export CSV / print village action sheets, and review citizen well reports. | `/priority`, `/village/:name`, `/compare`, `/officer` | Public read for Priority/Export/Print; `officer` role required for review queue (`/officer`). |
| **System Admin** | Monitor data provenance, validate & import real multi-year CSVs safely in transactions, inspect upload batches and audit logs. | `/officer`, `/data-method` | `admin` role + CSRF required for `/admin/*`. |

---

## 2. Core User Journey Sequence

```text
Landing (/) — clear purpose + single main action ("Find your village")
  └─> First-time 4-step guide (dismissible/compact)
  └─> Choose location (search / GPS / pinned village / map click)
        └─> Village status (/village/:name)
              ├─ Status badge + Score (0–100) + Snapshot year
              ├─ Plain-language answer ("Why is it Warning/Critical?")
              ├─ 3 practical actions + Sector demand breakdown (Agri / Ind / Home)
              ├─ Next steps: Compare (/compare) · Rainwater Calc (/calculator) · Print Action Card · Pin Village
              └─ Report a reading (/reports) or return to Priority Export (/priority)
```

---

## 3. Sitemap

- `/` — Home: Purpose, primary search/GPS action, 4-step guide, pinned villages (localStorage), status summary + distribution bar, district threshold stress breakdown (Feature #3), map with legend, top-10 attention list (mobile cards + desktop table), verified official links.
- `/village/:name` — Village Detail: Status, score, plain-language reason, 3 actions, **Sector Demand Breakdown** (Feature #1), **Pin Village** + **Print Action Card** (Feature #2), focused map, snapshot table, honest history gate, nearest 3 stations.
- `/priority` — Priority Table: URL-synced shareable filters (Feature #3), status/scarcity/depth/depletion filters, CSV export (formula-safe), mobile-friendly cards + desktop table, pagination.
- `/compare` — Compare Village: Compare station vs district average + up to 4 nearest stations (with axis unit labels, legend, and takeaway).
- `/calculator` — Rainwater Harvesting Calculator: Station rainfall prefill, visible formula, clamped bounds, EN/HI/MR translations.
- `/reports` — Citizen Well Water-Level Reports (DB-gated honestly when Postgres not configured).
- `/officer` — Officer Review Queue, Admin CSV Import (row-level error table), Audit Log (DB-gated honestly).
- `/login` — Sign in / Register (disabled submit when DB missing + honest explanation).
- `/data-method` — Dataset summary, year distribution chart (with axis labels & units), shared weights/thresholds, limitations, OpenAPI docs links.

---

## 4. Phase 5 — Feature Ranking (using REAL existing data only)

| Rank | Feature | Value | Effort | Uses Real Data? | Selected? |
|---|---|---|---|---|---|
| **1** | **Sector Demand Breakdown (Agri / Industry / Household)** on Village page + District summary bar | High — shows *who* uses groundwater (e.g. Agri vs Ind vs Home Ml & %) | Low | YES (`agriculturalUsage`, `industrialUsage`, `householdUsage`, `consumption`, `perCapitaUsage`) | **BUILD** |
| **2** | **Pinned "My Villages" (browser-saved, clearly labelled) + Printable Village Action Card (`window.print()`)** | High — lets farmers/officers save villages offline without login and print/PDF a clean 1-page action sheet | Low–Med | YES (real village summary + actions + date) | **BUILD** |
| **3** | **District Threshold Stress Breakdown + Shareable URL-synced Priority Filters** | High — officers see exact counts crossing each threshold (depth ≥ 15 m, depletion ≥ 7%, rain ≤ 600 mm, pH out of band) and click straight into shareable `/priority?...` links | Low–Med | YES (derived purely from 314 real rows via `shared/thresholds.ts`) | **BUILD** |
| 4 | Multi-year time-series charts / forecasts | Very high | Med | NO (only 1 row/station today) | Deferred until real CSVs |
| 5 | Photo upload via S3 presigned URLs | Medium | High | NO (needs AWS S3 + Postgres) | Deferred |

---

## 5. Task Checklist (Resume Tracker)

### Phase 0 — Understand (no code changes)
- [x] Read full frontend, backend, Prisma schema, shared thresholds, tests, CI, config
- [x] Run local baseline checks (`backend` typecheck + 9/9 Vitest, `frontend` typecheck + ESLint)
- [x] Audit live site at desktop (`1280px`), tablet (`768px`), mobile (`375px`)
- [x] Capture before screenshots in `docs/screenshots/before-v2/`
- [x] Write `docs/AUDIT-V2.md`

### Phase 1 — User Journey & Plan
- [x] Identify real users, sitemap, user flows, and rank Phase 5 features
- [x] Write `docs/PLAN-V2.md` and `docs/DECISIONS.md`
- [x] Commit, push PR, wait for CI, merge (`--no-ff`) Phase 0–1 docs branch (PR #9)

### Phase 2 — Fix What Is Broken (`fix/phase2-bugfixes`)
- [x] **V2-01**: Add dedicated auth rate limiter (`/login`, `/register`) & HTTPS-safe `secure` cookie flag
- [x] **V2-02**: Validate `GET /reports?status=` with Zod, record `previousStatus` in review audit log, reject partial coords (`lat` without `lng`), sanitize CSV `originalname` & handle empty CSV cleanly
- [x] **V2-03**: Disable `/login` submit when `!databaseConfigured` and explain why clearly
- [x] Add backend Vitest unit/API tests covering every bug fix (`backend/src/tests/phase2.test.ts`)
- [x] Run checks, push PR, verify CI + Vercel preview, merge (`--no-ff`) (PR #10)

### Phase 3 — Design System (`feat/phase3-design-system`)
- [x] Document calm water design tokens (`colors`, `typography`, `spacing`, `components`, light & dark) in `docs/DESIGN-SYSTEM.md`
- [x] Upgrade `frontend/src/components/ui.tsx` with reusable `DistributionBar`, `MapLegend`, `StatTile`, `SkeletonBox` and comfortable mobile tap targets (`min-h-[36px]`)
- [x] Ensure consistent borders, focus rings, print styles (`@media print`), and dark/light contrast
- [x] Run checks, push PR, verify CI + Vercel preview, merge (`--no-ff`) (PR #11)

### Phase 4 — Redesign Pages & Full EN/HI/MR i18n (`feat/phase4-redesign`)
- [x] Landing page (`HomePage`): clear purpose + single primary CTA, compact 4-step first-time guide, proportional status distribution bar, map legend, fixed-height loading skeleton (no CLS), mobile card rows (no clipped badges)
- [x] `VillagePage`, `PriorityPage`, `ComparePage`, `CalculatorPage`, `DataMethodPage`, `StationMap`, Footer: full EN/HI/MR translation coverage
- [x] Explicit chart axis labels, units, legends, and plain-language summaries on `ComparePage` & `DataMethodPage`
- [x] Run checks, push PR, verify CI + Vercel preview, merge (`--no-ff`) (PR #12)

### Phase 5 — Top 3 High-Value Features (`feat/phase5-features`)
- [x] **Feature #1**: Sector Demand Breakdown (`Agri / Industry / Household` stacked bar + `%` + per-capita usage) on Village page & District stats API/UI
- [x] **Feature #2**: Browser-saved Pinned "My Villages" (clearly labelled localStorage) + Printable Village Action Card (`window.print()`)
- [x] **Feature #3**: District Threshold Stress Breakdown (clickable real counts via `shared/thresholds.ts`) + URL-synced shareable filters on `/priority` (`minDepth`, `minDepletion`, `status`, `scarcity`, `search`, `sort`, copy share link)
- [x] Add backend API tests for new threshold breakdown / sector summary & verify frontend build (`backend/src/tests/phase5.test.ts`)
- [x] Run checks, push PR, verify CI + Vercel preview, merge (`--no-ff`) (PR #13)

### Phase 6 — Quality, Accessibility, SEO, Performance & Tests (`chore/phase6-quality`)
- [x] Per-route dynamic `<title>` + OpenGraph/Twitter meta tags + CSP-safe async font loading
- [x] Leaflet `preferCanvas={true}` + Vite `manualChunks` (`vendor-react`, `vendor-query`, `vendor-map`, `vendor-charts`)
- [x] Update Playwright E2E tests (desktop + 360px mobile) covering core journeys + HI/MR check + Phase 5 features
- [x] Run checks, push PR, verify CI + Vercel preview, merge (`--no-ff`) (PR #14)
- [x] Run live Lighthouse mobile audit against production & report REAL scores (`Perf 77 / A11y 100 / BP 100 / SEO 100`)

### Phase 7 — Docs & Release (`docs/phase7-release`)
- [x] Capture AFTER screenshots in `docs/screenshots/after-v2/` (desktop, mobile, tablet, dark, village, compare, priority)
- [x] Update `README.md` with real before/after notes, architecture, setup, usage guide, Lighthouse scores, and honest limitations
- [x] Final production verification on `https://jalrakshya.vercel.app`
- [ ] Merge final docs PR & deliver report with PR links, test/Lighthouse results, what remains, and before/after screenshots
