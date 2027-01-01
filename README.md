# Jal-Rakshya

Calm civic-tech groundwater platform for **Nashik District, Maharashtra** (`314` stations, `2016–2021` snapshot). Built in strict **TypeScript** with **React + Vite + Tailwind + React Query**, **Express + Prisma + PostgreSQL (Neon)**, **Zod**, **Vitest + Supertest**, and deployed on **Vercel**.

## Live App & Links
- **Live URL:** https://jalrakshya.vercel.app
- **API v1 Reference:** https://jalrakshya.vercel.app/api/v1/docs · [OpenAPI JSON](https://jalrakshya.vercel.app/api/v1/openapi.json)
- **GitHub Repository:** https://github.com/DevUmeshh/jal-rakshya

## Design System
- **Palette:** Primary `#1B4965`, Aqua `#2BB3C0`, Canvas `#F7FAFB`, Ink `#102A37` (with semantic green/amber/red only for status, always paired with a text label)
- **Typography:** `Inter` + `Noto Sans Devanagari`, `16px` minimum body, `tabular-nums` on figures
- **Navigation:** 5-section desktop top nav & mobile bottom nav (**Home, My Village, Priority, Insights, Tools**) with persistent **English / मराठी** toggle and dark/light mode

## Pages & Features
| Route | Description |
|---|---|
| `/` | Home: one-line promise, large village search + GPS, 3 key district figures (`314 / 53 / 225`), shortcuts to Priority, Calculator, and Insights |
| `/my-village` | Search, GPS nearest station, browser-saved pinned villages (with Clear All) |
| `/village/:name` | Status first, depth/rainfall/depletion cards, **SVG well cross-section**, inline district comparison, top 3 actions, sector demand, Report Card link |
| `/report-card/:name` | 1-page printable **Gram Sabha Report Card** (`Print / Save PDF` + **WhatsApp share link**) |
| `/priority` | Ranked table (`44px` mobile cards), collapsible filters, URL-synced shareable links, formula-safe CSV export |
| `/insights` | District sector demand bar chart with plain-language takeaway, clickable threshold stress cards, lazy-loaded coordinates-guarded map |
| `/calculator` | Rainwater harvesting calculator (roof area + type + rainfall → litres/year with visible formula & **Estimate** label) |
| `/tools/water-budget` | Recharge vs demand using **CGWB GEC-2015** basalt RIF norms (`2% / 7% / 13%`, labelled **Estimate**) |
| `/tools/simulator` | What-If scenario sliders (drip irrigation, recharge structures, crop shift) with editable assumptions & reset |
| `/tools/crop-advisor` | **FAO / ICAR** seasonal crop water-need reference ranges compared with station rainfall |
| `/tools/schemes` | Verified official `.gov.in` portals (`PMKSY`, `MahaDBT`, `WCD`, `GSDA`, `Jal Shakti`, `CGWB`, `India-WRIS`, `Nashik`) |
| `/compare`, `/data-method` | Village comparison chart, dataset metadata, weights/thresholds, limitations, OpenAPI docs |
| `/login`, `/reports`, `/officer` | Auth-gated citizen well reports, officer review queue, admin CSV import & audit log (requires PostgreSQL env vars) |

## Latest Live Quality Scores (`https://jalrakshya.vercel.app`)
- **Lighthouse Mobile (2026-12-30):** Accessibility **`100`** · Best Practices **`100`** · SEO **`100`** · **CLS `0`** · Performance **`78`** (`FCP 1.3 s`, `LCP 3.7 s`, `TBT 410 ms`, `SI 2.9 s`)
- **Backend tests:** `24/24` Vitest tests passing (`api.test.ts`, `phase2.test.ts`, `phase5.test.ts`, `validation.test.ts`, `alerts.test.ts`)
- **Responsive check:** `45/45` zero overflow across all 15 routes at `360px`, `768px`, and `1440px`

## Local Setup
```bash
npm run install:all
cp .env.example .env

cd backend
npm run build
npm test
npm run dev

cd ../frontend
npm run typecheck
npm run lint
npm run format:check
npm run dev
```

## Documentation
- [Data Sources & Assumptions](docs/DATA-SOURCES.md)
- [User Guide (Farmer / Gram Sabha / Official)](docs/USER-GUIDE.md)
- [Design System](docs/DESIGN-SYSTEM.md)
- [Audit V2](docs/AUDIT-V2.md)
- [Plan V2](docs/PLAN-V2.md)
- [Decisions Log](docs/DECISIONS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Interview Guide (25 Q&A)](docs/INTERVIEW_GUIDE.md)
