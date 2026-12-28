# Jal-Rakshya

Calm public-service groundwater monitoring app for **Nashik District, Maharashtra**. Built in strict **TypeScript** with **React + Vite + Tailwind + React Query**, **Express + Prisma + PostgreSQL (Neon)**, **Zod**, **Vitest + Supertest**, and deployed on **Vercel**.

## Live App & Links
- **Live URL:** https://jalrakshya.vercel.app
- **API v1 Reference:** https://jalrakshya.vercel.app/api/v1/docs · [OpenAPI JSON](https://jalrakshya.vercel.app/api/v1/openapi.json)
- **GitHub Repository:** https://github.com/DevUmeshh/jal-rakshya

## Screenshots (V2 After Redesign)
| Home (Desktop `1280×800`) | Home (Mobile `375×812`) |
|---|---|
| ![Home Desktop](docs/screenshots/after-v2/home-desktop.png) | ![Home Mobile](docs/screenshots/after-v2/home-mobile.png) |

| Village Record — Abhona (Desktop) | Home Dark Mode (Desktop) |
|---|---|
| ![Village Desktop](docs/screenshots/after-v2/village-Abhona-desktop.png) | ![Home Dark](docs/screenshots/after-v2/home-desktop-dark.png) |

*(Baseline before screenshots are preserved in [`docs/screenshots/before-v2/`](docs/screenshots/before-v2/).)*

## Architecture
```mermaid
flowchart LR
  U["Browser (React + TS + React Query + Tailwind)"] -->|"/api/v1/*"| V["Vercel Serverless Entry (api/index.js)"]
  V --> E["Express App (backend/src/app.ts)"]
  E --> S["Shared Rules (shared/thresholds.ts)"]
  E --> C["CSV Repository (314 snapshot rows)"]
  E --> P["Prisma ORM (PostgreSQL / Neon)"]
  P --> DB[("Neon Postgres: Users, Locations, Readings, Reports, Uploads, AuditLog")]
```

## Key Features
1. **First-time 4-step guide & village lookup (`/`)** — Dismissible onboarding, search, and Haversine GPS nearest-station lookup (`km`).
2. **District status summary, stress breakdown & sector demand (`/`)** — Unified counts (`314` total: `36` Safe, `225` Warning, `53` Critical), proportional bar, clickable threshold stress cards (`Depth ≥ 15 m: 40`, `Depletion ≥ 7%: 9`, `Rainfall ≤ 600 mm: 7`, `pH: 0`), and district sector demand (`Agri 58.6%`, `Industry 21.2%`, `Household 20.2%`).
3. **Map with status filters & legend (`/`)** — `All / Critical / Warning / Safe` filters aligned to `shared/thresholds.ts`, Leaflet `preferCanvas` rendering, and explicit color+text+score-band legend.
4. **Village page (`/village/:name`)** — Status badge + weighted score, plain-language reason, 3 practical actions, **Sector Demand Breakdown**, **Pin village** (browser-saved `localStorage`), **Print action card** (`@media print`), focused map with legend, nearby stations, and honest multi-year history gate.
5. **Priority Table (`/priority`)** — URL-synced shareable filters (`status`, `scarcity`, `minDepth`, `minDepletion`, `search`, `sort`, `page`), **Copy share link**, responsive mobile cards, and formula-injection-safe CSV export.
6. **Compare (`/compare`)** — Village vs Nashik district average and nearest neighbouring stations with axis-labelled chart and localized diffs.
7. **Rainwater Harvesting Calculator (`/calculator`)** — Station rainfall prefill, clamped input bounds, visible formula/assumptions, clearly marked **Estimate**.
8. **Citizen well reports (`/reports`) & Officer/Admin console (`/officer`)** — Auth-gated report submission (`pending`/`approved`/`rejected`), brute-force rate-limited login (`20/15 min`), CSRF protection, transactional CSV import with filename sanitization, and `AuditLog`.
9. **English, Hindi & Marathi** — `EN | हिं | मरा` switcher using `IBM Plex Sans` and `Noto Sans Devanagari` (loaded asynchronously, CSP-safe).
10. **Data and Method (`/data-method`)** — Dataset summary, year distribution chart, weights/thresholds from `/api/v1/meta`, limitations, and verified official portal links.

> **Database & Data Honesty Note:** Public station records (`314` stations, `2016–2021` single-year snapshot) serve from `data/raw/new_nsk_gwater.csv` and are clearly labelled as snapshot data. Multi-year trends and forecasts stay honestly disabled until real time-series data is supplied. Accounts, citizen reports, officer approvals, transactional CSV imports, and audit logs require `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET` in Vercel / `.env`; without them, auth/write routes explicitly return `503 DATABASE_REQUIRED` and the `/login` submit form is disabled.

## Latest Live Quality Scores (`https://jalrakshya.vercel.app`)
- **Lighthouse Mobile (2026-12-28):** Accessibility **`100`** · Best Practices **`100`** · SEO **`100`** · Performance **`77`** (`FCP 0.9 s`, `SI 1.2 s`, `LCP 3.4 s`, `TBT 460 ms`, `CLS 0.109` — main bottleneck is external OpenStreetMap raster tiles & Leaflet execution under 4× CPU throttling)
- **Backend tests:** `17/17` Vitest tests passing (`api.test.ts`, `phase2.test.ts`, `phase5.test.ts`)
- **Responsive check:** `0` horizontal overflow across all 9 routes at `360px`, `375px`, `768px`, and `1280px`

## Local Setup
```bash
npm run install:all
cp .env.example .env

# Backend (compiles TS + runs Prisma generate)
cd backend
npm run build
npm test
npm run dev

# Frontend (port 3000, proxies /api -> http://localhost:5000)
cd ../frontend
npm run typecheck
npm run lint
npm run format:check
npm run dev

# End-to-end tests (requires Playwright; defaults to http://127.0.0.1:5055)
# E2E_BASE_URL=http://localhost:3000 npx playwright test e2e/app.spec.ts
```

### Connect Neon PostgreSQL & Migrate
```bash
# Set DATABASE_URL, DIRECT_URL, JWT_SECRET in .env
cd backend
npx prisma migrate deploy
npm run db:seed

# Create first admin account (never hardcode passwords)
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD="use-a-strong-10+-char-password" npm run db:admin
```

## Documentation
- [Audit V2 (Baseline)](docs/AUDIT-V2.md)
- [Plan V2 (User Journeys & Roadmap)](docs/PLAN-V2.md)
- [Design System](docs/DESIGN-SYSTEM.md)
- [Decisions Log](docs/DECISIONS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Interview Guide (25 Q&A)](docs/INTERVIEW_GUIDE.md)
