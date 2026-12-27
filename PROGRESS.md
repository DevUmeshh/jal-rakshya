# Jal-Rakshya Upgrade Progress

## Status: COMPLETE & DEPLOYED
- **Live URL:** https://jalrakshya.vercel.app
- **Vercel project:** `umesh-jadhavs-projects-7ff13ea6/jalrakshya`
- **GitHub repo:** `https://github.com/DevUmeshh/jal-rakshya` (`main`)

## Completed
- [x] **Restructure** — `git mv` into `frontend/`, `backend/`, `data/raw/`, `docs/`; Vite migration; removed MongoDB code, `GovUpdates.jsx`, 8 unused analytics components, and unused Google Maps packages.
- [x] **Backend hardening & tests** — Routes/controllers/services/repositories, single threshold module (`backend/config/thresholds.js`), Zod validation (rejects `-999` water level), `helmet` CSP tuned for Leaflet tiles, `/api`-scoped CORS allowing same-origin requests, `express-rate-limit`, `X-Request-Id`, OpenAPI 3.1 (`/api/docs`, `/api/openapi.json`), `multer` 2.x memory storage, protected upload (`503 UPLOAD_DISABLED` when `ADMIN_UPLOAD_TOKEN` unset). **10/10 Vitest + Supertest tests passing.**
- [x] **Frontend features** — My Village (search + GPS), English/Hindi/Marathi switcher, Compare (district average + nearby stations), Priority List (filters, reasons, CSV export with formula-injection protection), Rainwater Harvesting Calculator (station prefill, visible assumptions, Estimate badge), Data & Method page, polished Dashboard & Analytics with honest insufficient-history gates, route-level code splitting (`index` chunk cut from 1,372 kB → 327 kB).
- [x] **Vercel deployment & live verification** — Deployed to `https://jalrakshya.vercel.app`:
  - `25/25` live HTTP/API route checks passed (including SPA refresh on inner routes, `404` on fake gov updates, `400` on invalid GPS, `503` on upload).
  - Status counts verified identical across all endpoints: **Safe 36 · Warning 225 · Critical 53 · Total 314**.
  - Headless Google Chrome QA (desktop `1280×800` + mobile `390×844`): **20/20 checks passed** (including `My Village` re-verified on `#actions-title`: 3 actions rendered), **0 console errors**, **0 page errors**, **0 failed local HTTP requests**.
- [x] **Docs** — Updated `README.md`, `.env.example`, `docs/ARCHITECTURE.md`, and `docs/VIVA_GUIDE.md`.

## Notes / Known Limitations
- **Read-only CSV mode:** Vercel serverless disks are ephemeral. To enable persistent live uploads or citizen submissions, attach hosted Postgres (e.g. Neon) and configure `DATABASE_URL` + `ADMIN_UPLOAD_TOKEN` in Vercel environment variables.
- **Single-year dataset:** `data/raw/new_nsk_gwater.csv` has 1 real row per station (2016–2021). Trends and forecasts remain honestly hidden until real multi-year time-series files are imported.
- **Translations:** Hindi and Marathi UI strings should be reviewed by a native speaker before official public launch.
