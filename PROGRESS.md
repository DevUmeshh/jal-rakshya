# Jal-Rakshya Upgrade Progress

## Goal
Upgrade Jal-Rakshya (Nashik groundwater monitoring) into a clean, honest, tested, accessible full-stack app deployed to Vercel.

## Decisions
- **Database mode:** Read-only bundled CSV (`data/raw/new_nsk_gwater.csv`, 314 unique locations, 1 real row each from 2016–2021). Zero synthetic data. `POST /api/upload/csv` is strictly protected behind `ADMIN_UPLOAD_TOKEN` (`503` disabled when unset on serverless/Vercel) with Zod validation and in-memory `multer` 2.x. Persistent live writes require hosted Postgres (e.g. Neon), documented in `docs/ARCHITECTURE.md` and `.env.example`.
- **Single threshold source:** `backend/config/thresholds.js` drives water score weights, status cutoffs (`Safe >= 70`, `Warning >= 40`, `Critical < 40`), alert thresholds, and `/api/meta`. District stats (`36 / 225 / 53 = 314`), district alerts, rankings, My Village, Compare, and Priority List all report identical counts.
- **No fabricated claims/updates:** Deleted `generateMultiYearData`, `generateGovUpdates`, `generateDistrictGovUpdates`, fake 2-second loading screen, `"Real-time"`, `"AI Insights"`, `"315+"`, and inaccurate CGWB-source claims in `pdfReport.js`.
- **Official links:** Verified portals (CGWB, India-WRIS, GSDA Maharashtra, IMD, Ministry of Jal Shakti, Nashik District Portal).
- **Languages:** English (`en`), Hindi (`hi`), Marathi (`mr`) via `frontend/src/context/LanguageContext.jsx`. Native-speaker review recommended before official public launch.
- **Vercel:** `vercel.json`, `api/index.js`, `frontend/dist` verified locally.

## Completed
- [x] **Restructure** — Baseline commit `e50112f`; `git mv` into `frontend/`, `backend/`, `data/raw/`, `docs/`; Vite migration; removed MongoDB code & unused analytics/Google Maps deps.
- [x] **Backend hardening & tests** — Routes/controllers/services/repositories, single threshold module, Zod validation (rejecting `-999` water level), `helmet` CSP tuned for Leaflet map tiles, `/api`-scoped CORS allowing same-origin requests, `express-rate-limit`, `X-Request-Id`, OpenAPI 3.1 (`/api/docs`, `/api/openapi.json`), `multer` 2.x memory storage, protected upload (`503` when unset / `401` invalid). **10/10 Vitest + Supertest tests passing.**
- [x] **Frontend features** — My Village (search + GPS), English/Hindi/Marathi switcher, Compare (district average + nearby stations), Priority List (filters, reasons, CSV export with formula-injection protection), Rainwater Harvesting Calculator (station prefill, visible assumptions, Estimate badge), Data & Method page, polished Dashboard & Analytics with honest insufficient-history gates, route-level code splitting (`index` chunk cut from 1,372 kB → 327 kB).
- [x] **Real Chrome QA (desktop 1280×800 & mobile 390×844)** — Caught and fixed a real CORS/CSP bug blocking same-origin Vite CSS/JS assets; re-ran and passed **20/20 checks**, **0 console errors**, **0 page errors**, **0 failed local HTTP requests**.
- [x] **Docs** — Updated `README.md`, `.env.example`, `docs/ARCHITECTURE.md`, and `docs/VIVA_GUIDE.md`.

## Remaining (requires user login)
- [ ] **Deploy to Vercel & verify live URL** — Blocked because Vercel CLI has no saved login credentials on this machine (`Error: No existing credentials found. Please run vercel login`).

## Next Steps for User
1. Run `vercel login` in your terminal.
2. Reply `"deployed"` or `"Vercel logged in — deploy now"` and I will run `vercel --prod` and re-verify every page and API route on the live URL.
