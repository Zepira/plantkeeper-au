# Where the data comes from

## What the original Garden Planner uses (investigated 11 Dec 2026)

Read from the full source of a duplicate of the Anthropic artifact:

| Data | In the original | Source |
|---|---|---|
| Plants | 19 records hand-written in the source: weeks relative to last frost, days, sq ft, sun, water, care tips, companions | None stated |
| Last frost | 8 USDA zones, one fixed date each | Hand-written |
| ZIP → zone | `zipzones.json` | 2023 USDA zones (PRISM Climate Group / USDA-ARS), ZIP points from Frostline (MIT) |
| Map | `zones.json` TopoJSON | Same |
| Daylight | Computed | SunCalc |
| Pot sizes | Minimum pot per plant | University of Illinois Extension, Iowa State |
| "How to do it" | Live Claude calls | — |

The planner is impressive because of its interface and a small, tight model. There is no plant API behind it.

## What this app uses

| Data | Now | Licence | Notes |
|---|---|---|---|
| Postcode climate (fallback) | 9 BOM stations (capital cities plus Scoresby), long-term monthly mean min/max and days ≤ 2 °C, read from BOM *Climate statistics for Australian locations* on 8–11 Dec 2026. A postcode gets its state capital's station. | © Commonwealth of Australia (BOM); used with attribution | Used only for postcodes SILO can't supply (Lord Howe, Norfolk, Christmas and Cocos Islands). Shown as a stand-in in the app. |
| Postcode climate | **Built 11 Dec 2026:** `src/data/climate.json`, 2,637 postcodes. `npm run climate` builds normals (min/max, frost days ≤ 2 °C, rain, dew point from vapour pressure, median first/last frost) for every postcode from SILO gridded daily data (1995–2024) at a point inside each ABS Postal Area | SILO CC BY 4.0; ABS POA CC BY 4.0 | Re-run yearly. Stored in `data/climate.json`; split at build time into `/climate/*.json` on Hosting and loaded one postcode at a time. |
| Zone label | Worked out from the climate (coldest-month mean, frost days, rainfall) | — | A label only; dates come from the plant rules. |
| Map outline | Natural Earth via `world-atlas` | Public domain | |
| Daylight | SunCalc | BSD | |
| Plants | `src/domain/plants.ts`, 19 drafted records | Ours | Unverified; see PLANT-DATA.md. |

### Not used, on purpose

- **matthewproctor/australianpostcodes** (GitHub): handy postcode → lat/long, but no licence is stated, so not for an app that will be sold.
- **Gardenate, The Seed Collection, Yates sowing charts**: copyrighted calendars from competitors. For checking only.
- **OpenFarm**: shut down in April 2025 (its data was CC0; the archived repo may be worth mining for structure).
- **Permapeople**: 8,000+ plants, CC-BY-SA, non-commercial; commercial use needs a negotiated fee. Possible later for an encyclopedia, not for planting rules.
