# Jal-Rakshya Data Sources & Assumptions

This document records every dataset, threshold, reference range, and official portal used by Jal-Rakshya so evaluators and users can verify the provenance of every number shown in the application.

## 1. Primary Groundwater Dataset
- **File:** `data/raw/new_nsk_gwater.csv`
- **Coverage:** **314 unique stations** in Nashik district, Maharashtra (**1 row per station**, zero duplicates, zero missing coordinates).
- **Years:** `2016–2021` (`2016`: 53, `2017`: 53, `2018`: 52, `2019`: 52, `2020`: 52, `2021`: 52).
- **Fields & Observed Ranges:**
  - `Groundwater Level (m)`: `4.5–19.8 m` below ground level
  - `Rainfall (mm)`: `580–1,400 mm`
  - `Groundwater Depletion Rate (%)`: `0.2–8.9%`
  - `pH`: `6.7–8.0`
  - `Consumption (Ml)`: `130–910 Ml`
  - `Per Capita Water Usage (l/d)`: `100–160 l/d`
  - `Agricultural Water Usage (Ml)`: `90–370 Ml`
  - `Industrial Water Usage (Ml)`: `5–320 Ml`
  - `Household Water Usage (Ml)`: `25–290 Ml`
  - `Water Scarcity Level`: `Low` (68), `Moderate` (102), `High` (99), `Severe` (34), `Extreme` (11)
  - `Latitude`: `19.6750–20.7840`, `Longitude`: `73.4512–74.8736`
- **Known Data Caveats:**
  - Single-year snapshot per station — **multi-year trends and forecasts are intentionally disabled** until multi-year India-WRIS/CGWB series are imported.
  - In **6 rows**, `Agricultural + Industrial + Household` differs from `Consumption (Ml)` by more than `1 Ml` (summed district total `104,785 Ml` vs `104,765 Ml`).
  - `data/raw/DB.csv` and `data/raw/nsk_groundwater.csv` (315 rows, no Lat/Lng) are kept in the repository as archival files and are not served by the app.

## 2. Composite Water Score & Status Bands (`shared/thresholds.ts`)
- Weights: Depth `35%` (`4–20 m`, inverted), Depletion `30%` (`0–10%`, inverted), Rainfall `25%` (`500–1,500 mm`, direct), pH deviation from `7.0` `10%` (`±1.5`, inverted).
- Status bands: `Safe` (`70–100`), `Warning` (`40–69`), `Critical` (`0–39`).
- This score is an **illustrative project index**, not an official CGWB/GSDA standard.

## 3. Rainwater Harvesting Calculator Assumptions
- Formula: `Harvest (L) = Roof Area (m²) × Rainfall (mm) × Runoff Coeff × Efficiency`.
- Runoff coefficients: Concrete/RCC `0.85`, Metal/GI `0.90`, Clay tile `0.75`, Brick/stone paved `0.70`.
- Suggested tank size: `25%` of annual harvest rounded up to `1,000 L` (minimum `1,000 L`).

## 4. Water Budget Estimator (CGWB GEC-2015 Basalt RIF Norms)
- Source: Central Ground Water Board (CGWB) **GEC-2015** methodology for Deccan Trap basalt (`BS01`).
  - Vesicular / jointed basalt: **13%** (norm range `12–14%`)
  - Weathered basalt: **7%** (norm range `6–8%`)
  - Massive / poorly jointed basalt: **2%** (norm range `1–3%`)
- Rainfall cap: `3,000 mm` per GEC-2015 guidelines.
- Formula: `Recharge (Ml) = Catchment Area (ha) × min(Rainfall, 3000) × 0.01 × (RIF% / 100)`.
- Because the CSV lacks village catchment area (`ha`), users enter area manually and outputs are labelled **Estimate**.

## 5. What-If Simulator Defaults (User-Editable Scenario Assumptions)
- Default values are illustrative and editable directly in the UI:
  - Drip irrigation saving factor: `30%` on covered agricultural share
  - Recharge structure yield: `1.5 Ml/year` per structure
  - Low-water crop shift saving factor: `25%` on shifted agricultural share
- Outputs are labelled **Scenario estimate (not a forecast)**.

## 6. Crop Water-Need Reference (FAO / ICAR)
- Seasonal consumptive-use (`ETc`) reference ranges (not sowing prescriptions):
  - Bajra (Pearl Millet): `300–500 mm` (2.5–3.5 months)
  - Onion: `350–550 mm` (3.5–5 months)
  - Wheat: `450–650 mm` (4–5 months)
  - Grape: `500–1,200 mm` (perennial cycle)
  - Cotton: `700–1,300 mm` (5–6 months)
  - Sugarcane: `1,500–2,500 mm` (~12 months)
- Verify locally with your Krishi Vigyan Kendra (KVK) or MPKV Rahuri before planting decisions.

## 7. Verified Official `.gov.in` Portals
- PMKSY Micro-Irrigation: https://pmksy.gov.in/microirrigation/
- MahaDBT Farmer Portal: https://mahadbt.maharashtra.gov.in/Farmer/Login/Login
- Soil & Water Conservation Dept (Maharashtra): https://wcd.maharashtra.gov.in/
- GSDA Maharashtra: https://gsda.maharashtra.gov.in/
- Ministry of Jal Shakti (DoWR): https://jalshakti-dowr.gov.in/
- Central Ground Water Board (CGWB): https://cgwb.gov.in/
- India-WRIS: https://indiawris.gov.in/
- Nashik District Portal: https://nashik.gov.in/
