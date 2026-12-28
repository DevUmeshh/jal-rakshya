# Jal-Rakshya Engineering & Product Decisions Log

This log records autonomous engineering, design, and scope decisions made during the V2 upgrade.

| Date | Phase | Decision | Rationale |
|---|---|---|---|
| 2026-12-28 | Phase 0 | Keep `DATABASE_URL` / `JWT_SECRET` unset in production and return `503 DATABASE_REQUIRED` honestly rather than mocking auth or faking persistence. | User prompt forbids weakening auth/CSRF/RBAC, changing production secrets, or inventing data/testimonials. |
| 2026-12-28 | Phase 0 | Keep bundled `data/raw/new_nsk_gwater.csv` (314 single-year rows, 2016–2021) clearly labelled as snapshot demo data with multi-year trends/forecasts disabled. | Zero fabricated water history allowed; honest limits match real data. |
| 2026-12-28 | Phase 0 | Use real GitHub PRs via `gh` CLI (verified logged in as `DevUmeshh`) and merge commits (`--no-ff`), never force-push or squash. | Satisfies strict Git workflow requirement in prompt. |
| 2026-12-28 | Phase 1 | Select 3 high-value Phase 5 features that use **100% real existing CSV fields**: (1) Sector Demand Breakdown, (2) Pinned "My Villages" + Printable Village Action Card, (3) District Threshold Stress Breakdown + URL-synced shareable Priority filters. | High practical value for citizens & officers with zero fake data or new paid infrastructure. |
| 2026-12-28 | Phase 3 | Retain the calm river-blue (`#1B4965`) + warm off-white (`#FAF9F6`) theme with IBM Plex Sans + Noto Sans Devanagari and light/dark CSS variables; add print CSS and comfortable touch targets (`>=36px` for buttons/controls). | Fits the existing approved design system while solving mobile tap-target and print-card needs. |
| 2026-12-28 | Phase 6 | Use Leaflet `preferCanvas={true}`, Vite `manualChunks`, non-blocking font loading, and dynamic route `<title>`/`<meta>` tags to push Lighthouse scores toward 90+ across all categories without adding heavy dependencies. | Reduces DOM SVG overhead (314 nodes -> 1 canvas), shrinks initial JS parse, and fixes render blocking & SEO title duplication. |
