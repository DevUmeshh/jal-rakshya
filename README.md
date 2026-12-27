# Jal-Rakshya

Transparent groundwater snapshot monitoring and village water-planning tool for **Nashik District, Maharashtra** — built with **React + Vite + Tailwind**, **Node.js + Express**, **Zod**, **Helmet**, and **Vitest/Supertest**, ready for **Vercel**.

> **Data Honesty Notice:** This app uses the bundled single-year-per-location snapshot dataset (`data/raw/new_nsk_gwater.csv`, **314 stations**, 1 recorded row per station across 2016–2021). It does **not** use live sensors, does **not** generate synthetic history, and does **not** fabricate government advisories. Multi-year trend charts and forecasts are hidden until at least 3 real recorded years are loaded.

---

## Features
- **My Village (`/my-village`)** — Search by name or tap **Use my GPS location** (Haversine nearest-station lookup) for one plain-language status answer, snapshot year, flag reasons, and 3 practical actions.
- **English, Hindi, and Marathi** — Instant language switcher (`EN | हिं | मरा`) in the navbar. *(Native-speaker review recommended before official public launch.)*
- **Priority List (`/priority`)** — Worst-scoring stations ranked first with filters (search, status, scarcity, min depletion, sort), exact threshold flag reasons, pagination, and spreadsheet-safe CSV export.
- **Compare (`/compare`)** — Compare any station against the **Nashik district average** and its **nearest neighbouring stations** with distance in km.
- **Rainwater Harvesting Calculator (`/calculator`)** — Planning estimate with Nashik station rainfall prefill, roof area (`m²` / `sq ft`), runoff coefficient, collection efficiency, suggested tank size, and visible formula/assumptions.
- **Dashboard & Analytics (`/dashboard/:location`, `/analytics/:location`)** — Leaflet/OpenStreetMap station map, KPIs, Water Score breakdown, sector usage charts, PDF export, and honest insufficient-history gates.
- **Data & Method (`/data-method`)** — Dataset summary, year distribution, live score weights/thresholds from `/api/meta`, honest limitations, and verified official portal links (CGWB, India-WRIS, GSDA Maharashtra, IMD, Jal Shakti, Nashik District).
- **OpenAPI 3.1 Docs (`/api/docs` & `/api/openapi.json`)** — Self-contained API documentation.

---

## Project Structure
```
jal-rakshya/
  api/index.js                  Vercel serverless entry wrapping Express
  backend/
    config/                     env.js, thresholds.js (single source of truth), officialLinks.js
    middleware/                 requestId.js, errorHandler.js, adminAuth.js
    validators/                 waterSchema.js (Zod)
    repositories/               waterRepository.js (CSV-only, zero synthetic rows)
    services/                   csvService.js, waterScoreService.js, alertService.js, waterService.js
    controllers/                location, water, meta, upload controllers
    routes/                     location, water, meta, upload routes
    openapi/spec.js             OpenAPI 3.1 spec + HTML docs renderer
    tests/api.test.js           Vitest + Supertest integration & unit tests
    app.js  server.js
  frontend/
    src/                        App.jsx, pages/, components/, context/, i18n/, utils/
    vite.config.js  tailwind.config.js  index.html
  data/raw/                     new_nsk_gwater.csv, DB.csv, nsk_groundwater.csv
  docs/                         ARCHITECTURE.md, VIVA_GUIDE.md, original HTML assets
  vercel.json  .env.example  PROGRESS.md
```

---

## Run Locally

```bash
npm run install:all
cp .env.example .env

# Terminal 1 — Express API (http://localhost:5000/api)
npm run dev:backend

# Terminal 2 — Vite Frontend (http://localhost:3000, proxies /api -> :5000)
npm run dev:frontend
```

### Tests & Build
```bash
# Backend Vitest + Supertest suite
cd backend && npm test

# Frontend production build (outputs to frontend/dist/)
npm run build:frontend
```

---

## Security & CSV Upload
- **Read-only on Vercel by default:** Vercel serverless filesystems are ephemeral. `POST /api/upload/csv` returns `503 UPLOAD_DISABLED` unless `ADMIN_UPLOAD_TOKEN` is set in environment variables.
- When enabled, uploads require a matching `x-admin-token` (or `Authorization: Bearer ...`) checked with `crypto.timingSafeEqual`, use `multer` 2.x in memory (5 MB limit), and validate every row with **Zod** (negative water levels like `-999`, out-of-range pH, invalid coordinates, etc. are rejected atomically with a row-level error report).
- Protected with `helmet`, CORS allow-list (`CORS_ORIGINS`), `express-rate-limit`, `1mb` JSON limit, `X-Request-Id`, and one consistent JSON error format.
- For **persistent** user-submitted data or uploads across serverless cold starts, attach a hosted PostgreSQL database (such as Neon) and configure `DATABASE_URL` in Vercel.

---

## Deploy to Vercel
```bash
vercel login
vercel --prod
```
Rewrites in `vercel.json` send `/api/*` to `api/index.js` and all other paths to `/index.html` (SPA refresh support).

---

## Documentation
- [Architecture & Data Integrity](docs/ARCHITECTURE.md)
- [Viva Guide](docs/VIVA_GUIDE.md)
- [API Reference](/api/docs) · [OpenAPI JSON](/api/openapi.json)
