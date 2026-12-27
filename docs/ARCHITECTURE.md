# Jal-Rakshya Architecture

## High-Level Flow

```
Browser (React 18 + Vite + Tailwind, EN/HI/MR, Leaflet Map)
   │
   │  /api/*  (Vite proxy locally; vercel.json rewrite in production)
   ▼
Express App (backend/app.js)  ←  api/index.js (Vercel serverless wrapper)
   ├─ Middleware: requestId → helmet → CORS allow-list → rateLimit → body limits
   ├─ Routes → Controllers → Services → Repository
   │     ├─ config/thresholds.js     (SINGLE source of truth for scores/statuses/alerts)
   │     ├─ config/officialLinks.js  (verified external portal links)
   │     ├─ validators/waterSchema.js (Zod row & query validation)
   │     └─ repositories/waterRepository.js (reads real rows from data/raw/new_nsk_gwater.csv)
   └─ Error Handler (consistent JSON envelope with code, message, requestId)
```

## Why Read-Only CSV Mode?
Vercel Serverless Functions run on ephemeral, read-only filesystems. Writing uploaded CSVs to disk does not persist across cold starts or instances. To avoid silent data loss or unauthenticated mutations:
- `GET` routes serve the bundled `data/raw/new_nsk_gwater.csv` (`314` unique locations, 1 real row each).
- `POST /api/upload/csv` is gated by `ADMIN_UPLOAD_TOKEN` (`503 UPLOAD_DISABLED` if unset) and clearly reports that memory writes are non-persistent.
- To support persistent writes in production, add hosted PostgreSQL (e.g. Neon) using `DATABASE_URL` in Vercel environment variables.

## Single Threshold Module (`backend/config/thresholds.js`)
Previously, District Stats counted stations by `scarcityLevel` while District Alerts counted them by `waterScore` status, causing conflicting numbers on the same screen. Now every endpoint (`stats/district`, `district-alerts`, `overview/all`, `rankings`, `priority`, `compare`, `summary`, and `/api/meta`) reads from `backend/config/thresholds.js`:
- **Safe:** `waterScore >= 70`
- **Warning:** `40 <= waterScore < 70`
- **Critical:** `waterScore < 40`

An automated test in `backend/tests/api.test.js` asserts exact equality across all three district endpoints.

## Data Honesty Rules
- `generateMultiYearData` was **deleted** — no synthetic 2016–2021 history is ever created.
- `generateGovUpdates` and `generateDistrictGovUpdates` were **deleted** — replaced with `OFFICIAL_LINKS` pointing directly to official public portals.
- Multi-year trends and linear regression forecasts require `>= 3` real recorded years (`>= 2` for YoY change); otherwise the API returns `available: false` and the UI explains why.
