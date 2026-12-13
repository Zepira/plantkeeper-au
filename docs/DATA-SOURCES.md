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
| Postcode climate | **Built 11 Dec 2026:** `data/climate.json`, 2,637 postcodes. `npm run climate` builds normals (min/max, frost days ≤ 2 °C, rain, dew point from vapour pressure, median first/last frost) for every postcode from SILO gridded daily data (1995–2024) at a point inside each ABS Postal Area | SILO CC BY 4.0; ABS POA CC BY 4.0 | Re-run yearly. Stored in `data/climate.json`; split at build time into `/climate/*.json` on Hosting and loaded one postcode at a time. |
| Zone label | Worked out from the climate (coldest-month mean, frost days, rainfall) | — | A label only; dates come from the plant rules. |
| Map outline | Natural Earth via `world-atlas` | Public domain | |
| Daylight | SunCalc | BSD | |
| Plants | `data/plants/` (100 drafted records, schema v3: 56 food plants (48 in D1, then sweet corn, broccoli, cabbage, cauliflower, fennel, eggplant, rockmelon and onion) and 44 ornamentals), built into `src/data/catalogue.json` | Ours; each value cites its sources | Unverified; see PLANT-DATA.md. |
| Chill hours | Median hours ≤ 7.2 °C, May–August, per postcode, from SILO daily min/max by Linvill's hourly model (`scripts/chill.mjs`) | SILO CC BY 4.0 | Weinberger count; overstates useful chill in mild climates (so chill portions are built too). |
| Chill portions | Median Dynamic-model chill portions, May–August, per postcode, from the same hourly estimate (Fishman, Erez and Couvillon 1987; constants as in chillR) | SILO CC BY 4.0 | Shown alongside hours; variety ratings are still in hours. |
| Consumption | `data/consumption/`: ABS Apparent Consumption 2024–25 (groups), dietary-guideline serves, preserve yields | ABS CC BY 4.0; others per source | Per-food splits are PlantKeeper assumptions on ABS groups (rebuilt 13 Dec 2026). Hort Innovation figures aren't used until it gives written consent (DATA-GAPS). |
| Reference calendar | `data/reference-calendar.json`, `docs/REFERENCE-CALENDAR.md`: published sowing months for 11 cities | Per source; mostly facts-only | Used in tests only. |

### Not used, on purpose

- **matthewproctor/australianpostcodes** (GitHub): handy postcode → lat/long, but no licence is stated, so not for an app that will be sold.
- **Gardenate, The Seed Collection, Yates sowing charts**: copyrighted calendars from competitors. For checking only.
- **OpenFarm**: shut down in April 2025 (its data was CC0; the archived repo may be worth mining for structure).
- **Permapeople**: 8,000+ plants, CC-BY-SA, non-commercial; commercial use needs a negotiated fee. Possible later for an encyclopedia, not for planting rules.

## The source registry (D1)

Every source a plant record, the consumption data or the reference calendar cites is in `data/sources.json`, with its licence as read on its own copyright or terms page, the date that was checked, and how we may use it:

- **source**: facts may be cited, in our own words.
- **starting point**: draft from it, cite it, check every value for Australia (OpenFarm, USDA PLANTS).
- **cross-check only**: read to check a value, never cited as the source of one (Gardenate, Yates, The Seed Collection, PFAF web pages, FAO EcoCrop, Food Plants International). `npm run plants:check` refuses them.
- **dont-use**: Practical Plants, the PFAF database download, Permapeople.
- **needsPermission** (a flag on any source): its terms need written consent. `npm run release:check` blocks deploys while shipped data cites it, until `permission: { grantedOn, by }` is recorded (ADR 0006).

Many "source" entries reserve all rights or allow only personal or non-commercial use. We take facts only (temperatures, distances, months, yes/no toxicity), cited, never wording, charts or tables. Before launch, a person should confirm this is acceptable for a paid app, especially for ABC, SGA, ASPCA and the council sowing guides (`docs/DATA-GAPS.md`). Hort Innovation forbids use without written consent; see the consumption section of DATA-GAPS.

| Id | Publisher | Use | Licence (short) |
|---|---|---|---|
| `silo` | Queensland Government | source | CC BY 4 |
| `abs-poa-2021` | Australian Bureau of Statistics | source | CC BY 4 |
| `bom-climate-stats` | Bureau of Meteorology | source | © Commonwealth of Australia |
| `ala` | Atlas of Living Australia (CSIRO) | source | Per dataset: mostly CC BY, some CC BY-NC |
| `wikidata` | Wikimedia Foundation | source | CC0 |
| `openfarm` | OpenFarm | starting point | CC0 (data) |
| `usda-plants` | USDA NRCS | starting point | US government work, public domain |
| `fao-ecocrop` | FAO | cross-check only | FAO terms |
| `pfaf-web` | Plants For A Future | cross-check only | Web text CC BY 4 |
| `pfaf-database` | Plants For A Future | dont-use | Non-commercial unless licensed |
| `practical-plants` | Practical Plants | dont-use | Non-commercial |
| `permapeople` | Permapeople | dont-use | CC BY-SA, non-commercial |
| `gardenate` | Gardenate | cross-check only | © Gardenate |
| `yates` | Yates Australia | cross-check only | © Yates |
| `seed-collection` | The Seed Collection | cross-check only | © The Seed Collection |
| `food-plants-international` | Food Plants International | cross-check only | Not stated |
| `sga` | Sustainable Gardening Australia | source | © Sustainable Gardening Australia, all rights reserved |
| `abc-gardening-australia` | ABC (Australian Broadcasting Corporation) | source | © ABC, ABC Terms of Use (personal, non-commercial use) |
| `aspca` | American Society for the Prevention of Cruelty to Animals | source | © ASPCA, all rights reserved |
| `wa-dpird` | Department of Agriculture and Food, Western Australia (now DPIRD) | source | © State of Western Australia, 2008 (on the farmnote) |
| `cornell-garden-yields` | Cornell Cooperative Extension | source | No licence or copyright line on the sheet |
| `psu-extension` | Penn State Extension | source | © 2026 The Pennsylvania State University (page footer) |
| `nt-dital` | Northern Territory Government | source | © Northern Territory Government |
| `lsu-agcenter-yields` | LSU AgCenter (Louisiana State University) | source | Copyright © LSU AgCenter |
| `abc-everyday` | Australian Broadcasting Corporation | source | © ABC |
| `daleys-fruit` | Daleys Fruit Tree Nursery | source | © Daleys Fruit Tree Nursery ('This website is copyright') |
| `anpsa` | Australian Native Plants Society (Australia) | source | Copyright 2026 ANPSA (footer) |
| `vro-archive` | State of Victoria (Agriculture Victoria), archived by CeRDI, Federation University | source | CC BY 4 |
| `scu-news` | Southern Cross University | source | © Southern Cross University (footer) |
| `clemson-hgic` | Clemson University Cooperative Extension | source | © 2026 Clemson University |
| `uf-ifas` | University of Florida IFAS Extension | source | Copyright © 2026 (University of Florida) |
| `anbg` | Australian National Botanic Gardens / Director of National Parks | source | © ANBG and CANBR |
| `uvm-yield-estimates` | University of Vermont Extension | source | © University of Vermont, all rights reserved (UVM terms of use) |
| `abc-news` | Australian Broadcasting Corporation (ABC) | source | © ABC |
| `qld-daf` | Queensland Government, Department of Agriculture and Fisheries | source | QMDB crop summaries (fig, citrus): © State of Queensland 2015, CC BY 3 |
| `beeaware` | Plant Health Australia | source | CC BY 3 |
| `abs-apparent-consumption` | Australian Bureau of Statistics | source | CC BY 4 |
| `hort-innovation-handbook` | Hort Innovation (Horticulture Innovation Australia Limited) | source | © Horticulture Innovation Australia Limited |
| `nhmrc-adg` | National Health and Medical Research Council | source | CC BY 4 |
| `nhmrc-adg-review` | National Health and Medical Research Council | source | © Commonwealth of Australia |
| `fsanz-ausnut-2023` | Food Standards Australia New Zealand | source | CC BY 4 |
| `nchfp-strawberry-jam-pectin` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-berry-jam-no-pectin` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-tomato-apple-chutney` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-apple-chutney` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-tomato-juice` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-crushed-tomatoes` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-tomato-sauce` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-bread-butter-pickles` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `nchfp-pickled-beets` | National Center for Home Food Preservation (University of Georgia) | source | © National Center for Home Food Preservation, all rights reserved |
| `csu-drying-fruits` | Colorado State University Extension | source | © Colorado State University |
| `usu-home-drying` | Utah State University Extension | source | Not read: the page links a USU copyright page that wasn't opened |
| `plantkeeper-assumption` | PlantKeeper | source | Our own |
| `ryde-council` | City of Ryde | source | City of Ryde disclaimer: no part may be reproduced without prior written permission |
| `hwqld` | Health and Wellbeing Queensland | source | Queensland Government copyright statement: CC BY 4 |
| `darebin-council` | City of Darebin | source | Darebin copyright page: reproduction allowed only for personal or non-commercial use, with |
| `home-harvest-2015` | Banyule, Nillumbik, Whittlesea and Manningham councils, text by Sustainable Gardening Australia | source | Booklet marked (c) Sustainable Gardening Australia 2015 |
| `yarra-ranges-council` | Yarra Ranges Council with Knox City Council | source | Yarra Ranges copyright page: no reproduction without prior written permission |
| `abc-hobart-cundall` | ABC Hobart | source | ABC: Terms of Use not checked (page blocked automated access) |
| `city-of-hobart` | City of Hobart | source | City of Hobart website disclaimer: licence for personal use only |
| `cogs` | Canberra Organic Growers Society (community group) | source | COGS terms of use: no reproduction without the copyright owner's permission |
| `green-adelaide` | Green Adelaide (SA Department for Environment and Water) | source | SA DEW copyright page: material may be reproduced with acknowledgement of the Government o |
| `wa-wastesorted` | Government of Western Australia (Waste Authority) | source | Only notice found: (c) Government of Western Australia |
