# Contributing to Jal-Rakshya

Thank you for helping improve Jal-Rakshya, a groundwater monitoring and planning tool for Nashik district.

## Principles
- **Data honesty first:** Never invent groundwater readings, historical trends, forecasts, or government advisories. Label estimates clearly and link official `.gov.in` portals directly.
- **Single source of truth:** Keep all scoring weights, status bands, alert thresholds, and validation bounds in `shared/thresholds.ts`.
- **No secrets in Git:** Never commit `.env` files, database URLs, JWT secrets, or OS metadata files (`desktop.ini`, `.DS_Store`).

## Local Setup
```bash
npm run install:all
cp .env.example .env

# Backend (port 5000)
cd backend
npm run db:generate
npm run typecheck
npm run build
npm test
npm run dev

# Frontend (port 3000, proxies /api -> http://localhost:5000)
cd ../frontend
npm run typecheck
npm run lint
npm run format:check
npm run build
npm run dev
```

## Branch & Commit Workflow
1. Branch from `main` using a descriptive prefix (`feat/`, `fix/`, `test/`, `docs/`, `chore/`).
2. Write small, logical commits with Conventional Commit subjects (`feat(i18n): ...`, `test(backend): ...`, `docs: ...`).
3. Open a pull request against `main`. Keep history honest — no empty commits or force-pushes.
4. Wait for the `CI` workflow (`verify`) and Vercel preview deployment to pass before merging with a merge commit.

## Pre-PR Checklist
- [ ] `backend`: `npm run typecheck`, `npm run build`, and `npm test` pass
- [ ] `frontend`: `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm run build` pass
- [ ] No horizontal overflow at `360px`, `768px`, and `1440px`
- [ ] Tap targets meet `44px` minimum height and semantic status colors are paired with text labels
- [ ] English, Hindi, and Marathi strings remain consistent (flag new regional strings for native-speaker review)
