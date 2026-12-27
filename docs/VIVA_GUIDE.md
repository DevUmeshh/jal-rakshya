# Jal-Rakshya Viva Guide

A short, honest explanation of the architecture, key engineering decisions, limitations, and likely viva questions.

## 1. Problem & Solution
Jal-Rakshya helps citizens and local planners in Nashik District understand groundwater snapshot conditions, find the nearest monitoring station (by search or GPS), compare a village against district averages and neighbours, identify worst-scoring priority stations, and estimate rooftop rainwater harvesting potential.

## 2. Why We Removed Synthetic Data & Fake Government Updates
The original hackathon prototype had `generateMultiYearData`, which manufactured 5 fake years per station from a single CSV row, and `generateGovUpdates`, which formatted hardcoded text as if published by CGWB/IMD/Collector. In an academic or civic tool, fabricated data and impersonated government text mislead users. We deleted both and replaced them with:
- Only the 314 real rows in `data/raw/new_nsk_gwater.csv`
- Honest **"Insufficient Real History"** gates for trends/forecasts
- Direct links to official portals (`cgwb.gov.in`, `indiawris.gov.in`, `gsda.maharashtra.gov.in`, `mausam.imd.gov.in`, `jalshakti-dowr.gov.in`, `nashik.gov.in`).

## 3. Why Vite Instead of Create React App?
Create React App (`react-scripts`) is unmaintained and slow. Vite uses native ES modules in development and Rollup for production builds, plus route-level code splitting (`React.lazy`).

## 4. Why One Threshold Module?
Previously, different screens disagreed on how many stations were "Critical" vs "Warning" because one endpoint checked `scarcityLevel` and another checked `waterScore`. Centralising weights, cutoffs, and alert rules in `backend/config/thresholds.js` guarantees consistent counts everywhere — verified automatically in `backend/tests/api.test.js`.

## 5. How Security & Validation Work
- **Helmet** sets hardened HTTP headers.
- **CORS allow-list** restricts cross-origin browser access.
- **Rate limiting** (`express-rate-limit`) throttles abusive traffic.
- **Zod** strictly validates query parameters and every uploaded CSV row (rejecting e.g. groundwater depth `-999`, pH `16`, invalid scarcity labels) atomically before committing anything.
- **Admin upload protection:** `POST /api/upload/csv` requires `ADMIN_UPLOAD_TOKEN` checked via `crypto.timingSafeEqual` (and returns `503` in read-only mode).
- **CSV export safety:** `PriorityList.jsx` neutralises spreadsheet formula-injection prefixes (`=`, `+`, `-`, `@`).

## 6. How Nearest Station & RWH Calculator Work
- **Nearest station:** Haversine great-circle distance formula between user GPS (`lat`, `lng`) and each station's coordinates, returning distance in kilometres.
- **Rainwater harvesting:** `Harvest (L) = Roof Area (m²) × Annual Rainfall (mm) × Runoff Coefficient × Collection Efficiency`. Every assumption is displayed openly and labelled **Estimate**.

## 7. Honest Limitations
- Single year per station (`2016–2021`) — no real time-series yet, so forecasts are hidden.
- Read-only CSV mode on Vercel (persistent uploads require hosted PostgreSQL such as Neon).
- Bundled CSV has not been independently audited against official CGWB/GSDA yearbooks.
- Water Score is an illustrative composite index, not an official government standard.
- Hindi and Marathi translations should be reviewed by a native speaker.

## 8. Likely Viva Questions
1. *How do you prove your API counts agree across pages?*
   Point to `backend/config/thresholds.js` and the Vitest assertion comparing `/api/water/stats/district`, `/api/water/district-alerts`, and `/api/water/priority`.
2. *Why didn't you save uploaded CSV files to the Vercel server folder?*
   Serverless functions are stateless and ephemeral; disk writes vanish on cold starts. Production persistence requires a managed database like Neon Postgres.
3. *How does your app handle bad sensor data like `-999`?*
   `backend/validators/waterSchema.js` enforces finite numeric bounds (`groundwaterLevel` in `0..300m`, `pH` in `0..14`, etc.). If any row fails, the whole upload is rejected with a row-level error report.
4. *Why is there no forecasting chart on Nashik stations right now?*
   Each station only has 1 recorded year in the CSV. Fitting a regression on 1 point (or fake generated points) would be scientifically dishonest. Our forecast service works and is unit-tested for `>= 3` real years.
5. *How does SPA refresh work on Vercel for `/dashboard/Abhona`?*
   `vercel.json` rewrites `/api/(.*)` to `/api` and every other path to `/index.html`, letting React Router handle the route cleanly on refresh.
