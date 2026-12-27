# Jal-Rakshya Architecture

## High-Level Flow

```
Browser (React 18 + Vite + TypeScript + React Query + Tailwind, EN/HI/MR, Leaflet Map)
   │
   │  /api/v1/*  (Vite proxy locally; vercel.json rewrite in production)
   ▼
Express App (backend/src/app.ts)  ←  api/index.js (Vercel serverless wrapper)
   ├─ Middleware: requestId → helmet → CORS allow-list → rateLimit → body limits → cookieParser
   ├─ Routes → Controllers → Services → Repository
   │     ├─ shared/thresholds.ts             (SINGLE source of truth for scores/statuses/alerts)
   │     ├─ backend/src/config/officialLinks.ts
   │     ├─ backend/src/validators/waterSchema.ts (Zod row & query validation)
   │     ├─ backend/src/repositories/waterRepository.ts (reads real rows from data/raw/new_nsk_gwater.csv)
   │     ├─ backend/src/openapi/spec.ts      (OpenAPI 3.1 JSON + HTML reference at /api/v1/docs)
   │     └─ backend/src/db/prisma.ts         (optional PostgreSQL / Neon via Prisma ORM)
   └─ Error Handler (consistent JSON envelope with code, message, requestId)
```

## Public Snapshot CSV + Optional PostgreSQL Persistence
Vercel Serverless Functions run on ephemeral, read-only filesystems, so local file writes do not persist across cold starts:
- Public station `GET` routes serve the bundled `data/raw/new_nsk_gwater.csv` (`314` unique locations, 1 real row each).
- `POST /api/v1/upload/csv` is gated by `ADMIN_UPLOAD_TOKEN` (`503 UPLOAD_DISABLED` if unset) and validates rows via Zod without silently persisting to disk.
- Persistent features—accounts (`/api/v1/auth/*`), citizen reports (`/api/v1/reports/*`), officer approval workflow, transactional admin CSV imports (`/api/v1/admin/import-csv`), and immutable `AuditLog` entries (`/api/v1/admin/audit-logs`)—use **Prisma + PostgreSQL (Neon)** configured via `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET`.
- When `DATABASE_URL` is absent, DB-backed endpoints explicitly return `503 DATABASE_REQUIRED`.

## Authentication, CSRF, and RBAC
- Sessions use `bcryptjs` password hashes and `httpOnly` JWT cookies (`backend/src/middleware/auth.ts`).
- State-changing authenticated routes enforce double-submit CSRF validation (`verifyCsrf`).
- Roles are `citizen`, `officer`, and `admin`, enforced via `requireRole(...)`.

## Single Threshold Module (`shared/thresholds.ts`)
Previously, District Stats counted stations by `scarcityLevel` while District Alerts counted them by `waterScore` status, causing conflicting numbers on the same screen. Now every endpoint (`stats/district`, `district-alerts`, `overview/all`, `rankings`, `priority`, `compare`, `summary`, and `/api/v1/meta`) and the frontend share `shared/thresholds.ts`:
- **Safe:** `waterScore >= 70`
- **Warning:** `40 <= waterScore < 70`
- **Critical:** `waterScore < 40`

Automated tests in `backend/src/tests/api.test.ts` (Vitest + Supertest) assert exact equality across `stats/district`, `district-alerts`, and `priority`.

## Data Honesty Rules
- `generateMultiYearData` was **deleted** — no synthetic 2016–2021 history is ever created.
- `generateGovUpdates` and `generateDistrictGovUpdates` were **deleted** — replaced with `OFFICIAL_LINKS` pointing directly to official public portals.
- Multi-year trends and linear regression forecasts require `>= 3` real recorded years (`>= 2` for YoY change); otherwise the API returns `available: false` and the UI explains why.
