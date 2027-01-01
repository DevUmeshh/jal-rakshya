# Jal-Rakshya User Guide

Quick guide for the three main groups using Jal-Rakshya (`https://jalrakshya.vercel.app`).

## 1. Citizens & Farmers
1. Open **Home** (`/`) and switch language to **मराठी** or **EN** in the top bar (your choice is saved automatically).
2. Type your village name in the search box or tap **Use my location** to find the nearest monitoring station by distance (`km`).
3. On your **Village** page (`/village/:name`), read:
   - Status badge (**Safe / Warning / Critical**) and recorded snapshot year
   - **Depth (m)**, **Rainfall (mm)**, and **Depletion rate (%)** compared to the Nashik average
   - The **Well Cross-Section** visual diagram showing how deep the water table sits
   - **Top 3 practical actions** tailored to the station's recorded numbers
4. Tap **Pin village** to save it in your browser under **My Village** (`/my-village`) for instant access next time — no login required.
5. Open **Tools** (`/tools`) to estimate:
   - **Rainwater Harvesting** (`/calculator`) — roof area and material → litres per year
   - **Crop Water-Need Reference** (`/tools/crop-advisor`) — compare FAO/ICAR crop water ranges against your village rainfall
   - **Official Scheme Finder** (`/tools/schemes`) — direct links to verified `.gov.in` portals

## 2. Sarpanch & Gram Panchayat (Gram Sabha)
1. Open your village page and tap **Open report card** (`/report-card/:name`).
2. Tap **Print / Save PDF** to print a clean single-page summary (navigation and buttons are hidden automatically in print view).
3. Tap **Share on WhatsApp** to share the key numbers, status, snapshot year, disclaimer, and link with your village group.
4. Use **Water Budget** (`/tools/water-budget`) with your local catchment area (`ha`) and basalt type to illustrate recharge vs demand, and **What-If Simulator** (`/tools/simulator`) to explore drip irrigation, recharge pit, and crop-shift scenarios during discussions.

## 3. District Officials & Admins
1. Open **Priority** (`/priority`) to rank all 314 stations by lowest score, deepest water table, highest depletion, or lowest rainfall.
2. Combine filters (`Status`, `Scarcity`, `Min depth`, `Min depletion`) — all filters sync directly into the URL so you can tap **Copy share link** to send the exact view to colleagues.
3. Tap **Export CSV** to download a spreadsheet-safe (formula-injection protected) CSV of the filtered list.
4. Open **Insights** (`/insights`) for the sector demand chart (`Agriculture / Industry / Household`), clickable threshold stress cards, and the interactive Nashik station map.
5. *(When PostgreSQL is connected)* Sign in at `/login` to review citizen well-level submissions at `/officer`, import validated CSV batches with Zod row-level rejection reports, and inspect the audit trail.
