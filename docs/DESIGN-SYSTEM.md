# Jal-Rakshya Design System

Calm public-service visual language built for farmers, citizens, and district water officers in Nashik. Designed for clarity in bright outdoor light, low-bandwidth mobile phones, and Devanagari (Hindi & Marathi) scripts.

## 1. Color Tokens (`frontend/src/index.css`)

| Token | Light Mode | Dark Mode | Purpose |
|---|---|---|---|
| `--color-river` | `#1B4965` | `#6BA4C8` | Primary brand, links, active controls, primary buttons |
| `--color-river-hover` | `#153A52` | `#8AB8D6` | Hover state for primary actions |
| `--color-river-tint` | `#EBF2F6` | `#1D2D38` | Subtle info banners, active nav pill, numbered badges |
| `--color-canvas` | `#FAF9F6` | `#14191D` | Warm off-white / dark slate page background |
| `--color-surface` | `#FFFFFF` | `#1C2329` | Cards, panels, tables, inputs, sticky header |
| `--color-subtle` | `#F2F0EA` | `#232B32` | Table headers, secondary hovers, placeholder surfaces |
| `--color-line` | `#DDD9D0` | `#303A43` | 1px crisp structural borders |
| `--color-ink` | `#1C242B` | `#ECEEF0` | Primary text (WCAG AAA on canvas/surface) |
| `--color-muted` | `#525C65` | `#9DA7B1` | Secondary labels, captions, table notes (WCAG AA+) |
| `--color-safe` / `-bg` | `#1F6E43` / `#EAF4EE` | `#6BC492` / `#162B20` | Safe status (70–100) — ALWAYS paired with text label |
| `--color-warning` / `-bg` | `#8A5A00` / `#FDF4E2` | `#E5B858` / `#2E2514` | Warning status (40–69) — ALWAYS paired with text label |
| `--color-critical` / `-bg` | `#9E2A2B` / `#FBEAEA` | `#E68282` / `#321A1B` | Critical status (0–39) — ALWAYS paired with text label |

**Rule:** Never convey status by color alone. Every dot, badge, bar, or filter pairs color with an explicit text label and numeric score band.

## 2. Typography
- **Latin & UI:** `IBM Plex Sans` (`400`, `500`, `600`, `700`)
- **Devanagari (HI / MR):** `Noto Sans Devanagari` (`400`, `500`, `600`, `700`)
- **Numeric alignment:** Use `tabular-nums` on every score, depth (`m`), rainfall (`mm`), depletion (`%`), pH, distance (`km`), and year cell.
- **Scale:** Page H1 `24px–28px semibold`, Section H2 `18px semibold`, Body `14px–16px`, Table/label `12px–14px`.

## 3. Layout, Spacing & Touch Targets
- Max content width: `1200px` centered with `16px` mobile / `24px` tablet+ padding.
- Border radius: `4px` (`rounded-sm`) for buttons, inputs, panels, badges. Flat thin borders (`1px solid var(--color-line)`), zero glassmorphism or heavy shadows.
- Minimum comfortable interactive tap target on mobile: `min-h-[36px]` for primary buttons, language toggles, icon buttons, and filters.
- Focus indicator: `2px solid var(--color-river)` with `2px` offset (`:focus-visible`).

## 4. Reusable Components (`frontend/src/components/ui.tsx`)
- `PageHeader` — Consistent H1, concise lead copy, right-aligned action buttons.
- `StatusLabel` — Semantic status badge (`Safe`, `Warning`, `Critical`).
- `Button` — Primary (`river` fill) & secondary (`surface` + border) with `min-h-[36px]`.
- `DataNotice` — Left-accented honest single-year snapshot disclaimer linking to `/data-method`.
- `StatTile` — Crisp KPI cell for summary grids with label, `tabular-nums` value, and optional note.
- `DistributionBar` — Accessible proportional stacked horizontal bar with inline percentage legend.
- `MapLegend` — Explicit map color key with text labels and score ranges.
- `SkeletonBox` — Fixed-height loading placeholder to prevent cumulative layout shift (CLS).
- `LoadingState`, `ErrorState`, `EmptyState` — Consistent async states everywhere.

## 5. Print Styles (`@media print`)
- Hide sticky header, footer, maps/interactive buttons via `.no-print`.
- Render crisp black-on-white bordered panels with `break-inside: avoid` so village action cards print cleanly on a single A4 sheet.
