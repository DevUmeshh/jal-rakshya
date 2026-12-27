# Jal-Rakshya Upgrade Progress

## Goal
Upgrade Jal-Rakshya (Nashik groundwater monitoring) into a clean, honest, tested, accessible full-stack app deployed to Vercel.

## Decisions
- **Database mode:** Read-only bundled CSV (`data/raw/new_nsk_gwater.csv`, 314 unique locations, 1 real row each from 2016–2021). Zero synthetic data. `POST /api/upload/csv` is strictly protected behind `ADMIN_UPLOAD_TOKEN` (`503` disabled when unset on serverless/Vercel) with Zod validation and in-memory `multer` 2.x. Persistent live writes require hosted Postgres (e.g. Neon), documented in `docs/ARCHITECTURE.md` and `.env.example`.
- **Single threshold source:** `backend/config/thresholds.js` drives water score weights, status cutoffs (`Safe >= 70`, `Warning >= 40`, `Critical < 40`), alert thresholds, and `/api/meta`. District stats, district alerts, rankings, My Village, Compare, and Priority List all use the same counts.
- **No fabricated claims/updates:** Deleted `generateMultiYearData`, `generateGovUpdates`, `generateDistrictGovUpdates`, fake 2-second loading screen, `"Real-time"`, `"AI Insights"`, and `"315+"` claims.
- **Official links:** Replaced generated updates with verified official portal links (CGWB, India-WRIS, GSDA Maharashtra, IMD, Ministry of Jal Shakti, Nashik District Portal).
- **Languages:** English (`en`), Hindi (`hi`), Marathi (`mr`) via lightweight React context (`frontend/src/i18n/`). Native-speaker review recommended before official public launch.
- **Vercel:** Kept working (`vercel.json`, `api/index.js`, `frontend/dist`).

## Completed
- [x] **Phase 1: Restructure** — `git init` baseline (`e50112f`), `git mv` into `frontend/`, `backend/`, `data/raw/`, `docs/`, migrated CRA → Vite (`.jsx`, `VITE_API_URL`, dev proxy), removed MongoDB models/seed/mongoose, verified 24/24 GET endpoint parity and Vite build.

## In Progress
- [ ] **Phase 2 & 3: Backend hardening, correctness, OpenAPI docs, and Vitest/Supertest tests**

## Next
- [ ] **Phase 4: Frontend core fixes, i18n (EN/HI/MR), My Village, Compare, Priority List (CSV export), RWH Calculator, Data & Method**
- [ ] **Phase 5: Polish Dashboard, Analytics, Home, code splitting, accessibility, and ESLint**
- [ ] **Phase 6: Build, unit/integration tests, and Playwright real-browser QA (desktop + mobile)**
- [ ] **Phase 7: Deploy to Vercel & verify live URL (requires `vercel login`)**

## Known Problems / Blockers
- `vercel whoami` currently fails (`The specified token is not valid`). User will need to run `vercel login` before live deployment.
- `data/raw/new_nsk_gwater.csv` has only **1 real row per location**; trend charts and linear regression forecasts must remain disabled/hidden with an honest explanation until multi-year real station data is loaded.
