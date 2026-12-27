# Jal-Rakshya

Calm public-service groundwater monitoring app for **Nashik District, Maharashtra**. Built in strict **TypeScript** with **React + Vite + Tailwind + React Query**, **Express + Prisma + PostgreSQL (Neon)**, **Zod**, **Vitest + Supertest**, and deployed on **Vercel**.

## Live App & Links
- **Live URL:** https://jalrakshya.vercel.app
- **API v1 Reference:** https://jalrakshya.vercel.app/api/v1/docs · [OpenAPI JSON](https://jalrakshya.vercel.app/api/v1/openapi.json)
- **GitHub Repository:** https://github.com/DevUmeshh/jal-rakshya

## Screenshots
| Home (Desktop `1280×800`) | Home (Mobile `360×800`) |
|---|---|
| ![Home Desktop](docs/screenshots/home-desktop.png) | ![Home Mobile](docs/screenshots/home-mobile.png) |

| Village Record — Abhona (Desktop) | Village Record — Abhona (Mobile `360×800`) |
|---|---|
| ![Village Desktop](docs/screenshots/village-desktop.png) | ![Village Mobile](docs/screenshots/village-mobile.png) |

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
1. **Village search & "Use my location"** — Haversine nearest-station lookup (`km`).
2. **Village page (`/village/:name`)** — Status label, reason grounded in exact thresholds, snapshot year, 3 practical actions, focused map, nearby stations, and honest history gate.
3. **Compare (`/compare`)** — Village vs Nashik district average and nearest neighbouring stations.
4. **Map with status filters (`/`)** — `All / Critical / Warning / Safe` filters aligned to `shared/thresholds.ts`.
5. **Citizen well reports (`/reports`)** — Auth-gated submission marked `pending` until officer review; citizen sees approval status and officer note.
6. **Officer & Admin console (`/officer`)** — Report approve/reject queue, admin transactional CSV import with Zod row validation, and immutable `AuditLog` view.
7. **Priority Table (`/priority`)** — Lowest-score-first table with filters, triggered threshold reasons, and formula-injection-safe CSV export.
8. **Rainwater Harvesting Calculator (`/calculator`)** — Station rainfall prefill, visible formula/assumptions, clearly marked **Estimate**.
9. **English, Hindi & Marathi** — `EN | हिं | मरा` switcher using `IBM Plex Sans` and `Noto Sans Devanagari`.
10. **Data and Method (`/data-method`)** — Dataset summary, year distribution, weights/thresholds from `/api/v1/meta`, limitations, and verified official portal links.

> **Database & Persistence Note:** The public station records (`314` stations, `2016–2021` single-year snapshot) serve immediately from `data/raw/new_nsk_gwater.csv`. Accounts, citizen reports, officer approvals, transactional CSV imports, and audit logs require setting `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET` in Vercel / `.env`. Without them, auth/write endpoints explicitly return `503 DATABASE_REQUIRED`.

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

# End-to-end smoke tests (requires @playwright/test; defaults to http://127.0.0.1:5055)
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
- [Architecture](docs/ARCHITECTURE.md)
- [Audit Report](AUDIT.md)
- [Interview Guide (25 Q&A)](docs/INTERVIEW_GUIDE.md)
- [Progress Log](PROGRESS.md)
