# Jal-Rakshya Portfolio v3 Progress

## Branch
`feat/portfolio-v3` (based on `release-sync` / `origin/main` @ `639e982`)

## Completed
- [x] **Phase 1: Foundation**
  - Strict TypeScript across `shared/thresholds.ts`, `backend/src/`, and `frontend/src/`.
  - Shared single-source module `shared/thresholds.ts` used by both backend and frontend.
  - Installed `@tanstack/react-query`, ESLint (`eslint.config.mjs`), Prettier (`.prettierrc`), strict `tsc`.
  - Removed duplicate charting/animation libraries (`chart.js`, `react-chartjs-2`, `framer-motion`) and superseded JS/JSX files.
  - Restructured API cleanly under **`/api/v1`** (plus `/api/health`, `/api/docs`, `/api/openapi.json` convenience aliases) and updated `api/index.js` + `vercel.json` to compile and bundle `backend/dist/`.
  - Verified gates: backend `tsc` **0 errors**, **8/8 Vitest + Supertest tests passing**, frontend `tsc --noEmit` **0 errors**, `eslint src` **0 errors / 0 warnings**, `vite build` **0 warnings** (`index` bundle down to **230 kB / 73 kB gzip**, CSS **16.6 kB / 4.2 kB gzip**).
- [x] **Phase 2: Calm Public-Service UI Design**
  - Deep river blue (`#1B4965`), warm off-white (`#FAF9F6`), dark ink (`#1C242B`), semantic Safe/Warning/Critical colors only for status with visible text labels.
  - Typography: `IBM Plex Sans` + `Noto Sans Devanagari`.
  - Thin `1px` borders, `4px` corners, zero gradients, zero glassmorphism, zero glowing shadows, zero emojis, zero decorative animations, zero giant hero, zero identical feature card rows.
  - Map and search first on Home, compact status strip (`314 / 36 / 225 / 53`), status filter buttons, crisp tables, light + dark mode, EN/HI/MR switcher.
  - Real headless Chrome QA verified **0 console errors, 0 page errors, 0 failed local requests**, and **zero horizontal overflow at `360px`** across all routes.
  - Captured desktop (`1280×800`) and mobile (`360×800`) screenshots of Home and Village for design approval.

## Waiting on User (before Phase 3)
1. **Design approval** on the Home and Village desktop/mobile screenshots.
2. **Neon PostgreSQL database** (`DATABASE_URL` + `DIRECT_URL` added to Vercel env vars and local `.env`, never pasted in chat) so Phase 3 can run Prisma migrations, seed `314` stations, and build real auth (`citizen` / `officer` / `admin`), citizen well reports, officer review queue, and CSV upload audit log.

## Remaining Phases
- [ ] **Phase 3:** Prisma + Neon PostgreSQL + migrations + seed + Auth (httpOnly cookies, CSRF, roles, rate limit, helmet) + admin CSV import with audit log
- [ ] **Phase 4:** Citizen report submission/approval flow end-to-end UI ↔ DB + Officer dashboard integration
- [ ] **Phase 5:** Unit/API tests + committed Playwright E2E (desktop & mobile) + Lighthouse mobile (target 90+)
- [ ] **Phase 6:** GitHub Actions CI + PR into `main` + README screenshots & architecture diagram + 25-question interview guide + Vercel deploy & full live verification
