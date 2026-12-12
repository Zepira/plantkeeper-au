# PlantKeeper: Garden Planner teardown and Australian data options

_Researched 11 Dec 2026. Covers the Anthropic "Garden Planner" artifact (claude.ai/artifact/9KALhm328samky5h1d7ux7), what of it PlantKeeper can reuse, and where Australian equivalents of its data can come from. Nothing here is decided. Copy of `research/plantkeeper-data-options.md` in the Zepira Labs Claude project (the source of truth)._

## 1. What the Garden Planner does

Tested in the browser (zone 6 example, "Easy first garden" set):

- **Where:** a US ZIP code or a click on a hardiness-zone map → "Zone 6, last frost Apr 20".
- **What in:** window, pots, bed (size in feet, e.g. 4 × 8 = 32 sq ft) or plot.
- **Plant list** (Vegetables / Herbs / Flowers), each with difficulty ("Easy to grow", "Takes some care") and a "Good match" badge for the zone. Expanding a plant shows: days to first harvest (tomato 75), space (tomato 4 sq ft), sun, water, companion pairs with a reason ("Good next to basil. Basil repels aphids…"), and care tips.
- **Starter sets:** Salsa, Salad, Cooking herbs, Cut flowers, Easy first garden.
- **"What to do next"** card ("Mar 9 — Start lettuce seeds indoors") with Add to calendar and How to do it.
- **Your year:** a Gantt per plant (indoors → growing → ready to pick) against a last-frost line, with "Play the year".
- **Your bed on <date>:** the bed drawn to scale on a 1 ft grid, plants placed as blocks, a date scrubber showing what's in the ground on that day, "Fill the bed", and "N good pairs side by side".
- **After that:** a dated task list (start indoors, sow outside, transplant…).
- **Ask Claude:** free-text set-up and "Ask Claude to pick" (live Claude calls inside the artifact).

## 2. Where its data comes from — confirmed from the source (11 Dec 2026)

Alana duplicated the artifact, which exposed its files: the full React source of version 9 (`source.txt`, ~3,000 lines), `zones.json`, `zipzones.json` and a README. **There is no plant database or API behind it. All the "data" is small and hand-written in the source.**

| Data | What it actually is | Source |
|---|---|---|
| Plants | **20 plants** in one `PLANTS` constant: 8 vegetables (tomato, pepper, lettuce, carrot, cucumber, bush beans, zucchini, radish), 5 herbs (basil, cilantro, mint, parsley, chives), 7 flowers (marigold, zinnia, sunflower, nasturtium, cosmos, lavender…). Each has: `indoor`, `transplant`, `sow`, `harvestStart`, `harvestEnd` (all **weeks relative to last frost**), `days`, `sqft`, `sun`, `water`, `difficulty`, 4 care tips, `companions[]` and `keepApart[]` each with a one-line reason. | **Uncredited, hand-written** (general gardening knowledge; likely Claude-drafted). Not checked against a stated source. |
| Last frost | A table of **8 zones (3–10), one fixed date each** (zone 6 = "Apr 20", zone 9 = "Mar 1"…). Every ZIP in a zone gets the same date. | Hand-written |
| ZIP → zone | `zipzones.json` (120 KB) built from the 2023 USDA zone polygons; ZIP locations from **Frostline** (MIT). Alaska/Hawaii use one zone per state. | PRISM Climate Group / USDA-ARS 2023, Frostline |
| Zone map | `zones.json` (330 KB TopoJSON), simplified, drawn with d3-geo | PRISM / USDA-ARS |
| Daylight strip | Computed live with **SunCalc** from the ZIP's lat/long | SunCalc (library) |
| Pot sizes | Minimum pot per plant (tomato 20″, pepper 16″…) | University of Illinois Extension; Iowa State pot table |
| "How to do it", "Ask Claude to pick", free-text set-up | Live Claude calls with short prompts (e.g. "Explain to a first-time gardener… at most 4 numbered steps, under 80 words. Job: …, around <date>, in USDA zone N") | Claude at runtime |
| Art / icons | Hulme flower plates (public domain), Phosphor icons (MIT) | — |

**What this means for PlantKeeper:** the blocker was never that a great dataset exists and you couldn't find it. The planner gets its polish from the UI, a tight model and 20 hand-curated plants. The Australian version needs (a) a better location layer than "one frost date per zone", which SILO provides, and (b) the same kind of small curated plant table, written for Australia and checked.

### The timing model
`stagesOf(plant, frostWeek)`: indoor start = frost + `indoor` weeks; outside = frost + `transplant` (or `sow`); pick window = frost + `harvestStart`…`harvestEnd`. `stageAt()` returns before / indoors / growing / pick / done for any week. Jobs ("Start X seeds indoors", "Move X outside", "First X ready to pick", "Last week to pick X") are generated from the same numbers. **One frost date drives everything**, which is why it doesn't transfer to frost-free Australia.

## 3. How bed organisation works — confirmed from the source

```
arrange(plants):   sort by area (sqft × count), largest first; then build a chain greedily —
                   each next plant scores +2 if it helps the previous one, −4 if it harms it
layoutBed():       scale the planted area to a copy of the bed's shape (f = √(used/available)),
                   then d3.treemap with treemapSquarify (ratio 1) over that chain → one rectangle per crop
                   blocks that share an edge → "good pairs side by side" / "should be apart" warnings
inside a block:    n plantings laid out in a grid (across = √(n·w/h)), each drawn as a circle
fillBed():         add one planting at a time to whichever crop has the least ground, until nothing fits
```

Corrections to what I inferred earlier: the layout is **not time-aware**. Every crop keeps its block all year; only the drawing changes with the date (dashed outline → seedling → green disc that grows → crop colour when ready → outline when finished). Succession planting and crop rotation aren't modelled. Pots and windowsills use simple slots (one planting per pot, one per 8″ of sill).

## 4. Why a straight port won't work in Australia

- **Frost isn't the limiter for most Australians.** Brisbane, Perth, most of coastal NSW and the tropics see little or no frost, so "weeks after last frost" gives nonsense. There the limits are **summer heat and the wet season** (e.g. lettuce bolts; tomatoes are a winter crop in the tropics).
- **Sun comes from the north.** Tall plants go on the **south** side of a bed so they don't shade the rest (the US version assumes the opposite).
- **Metric:** beds in metres, grid in 30 cm cells (close to 1 ft, so the square-foot logic carries over).
- **Zones:** Australia has no official USDA-style map. Options in use: the ANBG/Dawson 1991 hardiness map (7 zones, old, coarse); the 5 broad gardening zones (tropical, subtropical, arid, temperate, cool) used by seed companies and Organic Gardener; and BOM's Köppen / temperature-humidity classifications.

## 5. Australian data options

### 5a. Location layer (postcode → climate)

| Option | What you get | Licence / cost | Verdict |
|---|---|---|---|
| **A. Broad zones by hand** | Postcode → one of 5 zones | Free; your own mapping | Quick, but zones are huge (Melbourne and alpine share "cool") |
| **B. Compute it from SILO** ✅ | Per postcode: average last and first frost (min ≤ 2 °C), frost days per month, monthly mean min/max, hot days (> 30 °C) | SILO is **CC BY 4.0**, free, daily gridded (~5 km) data 1889–present | **Recommended.** Same depth as PRISM, honest for frost-free areas |
| C. BOM gridded climatologies | Potential frost days, Köppen grids | Some free maps (CC BY); grids mostly sold | Use the Köppen/temp-humidity zones as labels only |

**How B works:** download ABS **Postal Areas** (ASGS, ~2,600 polygons) → take each centroid (or a few sample points for big rural ones) → pull SILO daily min/max for, say, 1995–2024 → compute per postcode:
- `lastFrost`, `firstFrost` (median and a cautious 80th-percentile date), or `frostFree: true`
- monthly mean min/max (proxy for soil temperature)
- `hotDays` per month (> 30 °C) and a wet-season flag (from SILO rainfall)
- a display zone label (tropical…cool) derived from those numbers

It's a one-off script (Node or Python on your PC, not a server) producing a ~200 KB JSON shipped with the app or kept in Firestore. Re-run yearly. Cost: A$0. Attribution line in the app for SILO and ABS.

### 5b. Plant layer

| Source | Notes | Verdict |
|---|---|---|
| **Your own curated table** ✅ | Your `plantdb` seed already has the right shape (17 plants, AU zones 1–7, purchase links to The Seed Collection, Gardening Australia guides) | **Primary.** ~60–80 common edibles/herbs/flowers covers most gardens |
| Claude-assisted drafting | Draft each plant's numbers, then check against two published sources before shipping | Fine for drafting; never ship unchecked |
| Permapeople API | 8,000+ plants, built from PFAF; free for non-commercial (CC-BY-SA), paid by negotiation for commercial | Useful for an encyclopedia later; ask for a quote |
| OpenFarm | Shut down April 2025; data was CC0; repo archived | Check whether the archive holds a data dump worth mining |
| Growstuff | Open-data crowdsourced crop and harvest records, API | Nice-to-have signals, not core data |
| Gardenate, Seed Collection sowing charts, Yates | Copyrighted calendars from would-be competitors | **Don't copy.** Use only to sanity-check your own numbers |

## 6. Proposed model: rules, not calendars

Instead of storing a month list per zone (what `seasonalTimelineByZone` does now, and what goes stale), store **per-crop temperature rules** and compute the windows for any postcode:

```ts
crop {
  id, name, family,              // family → rotation
  spacingCm, heightCm, sqCells,  // layout
  daysToHarvest, harvestWindowDays,
  frostTender: boolean,
  sowSoilMinC, growMinC, growMaxC, // e.g. tomato 16 / 10 / 32
  boltsAboveC?,                  // lettuce, coriander
  startIndoorsWeeks?, transplantAfterWeeks?,
  sun, water, difficulty,
  companions: [{ id, good: boolean, reason }]
}
location { postcode, lastFrost?, firstFrost?, frostFree, monthly[{minC, maxC, hotDays, rainMm}] }
```

A window opens when the month's conditions meet `sowSoilMinC`/`growMinC` (and past last frost if `frostTender`) and stays open while the crop can reach harvest before conditions exceed `growMaxC`/`boltsAboveC` or the first frost. This gives "tomatoes in winter" for Cairns and "after mid-October" for Melbourne from the same data, with no zone tables. Keep the existing zone months as test fixtures: the computed windows should roughly match published AU sowing charts.

## 7. Bed layout for PlantKeeper

1. Bed in cm → grid of 30 cm cells; each crop's footprint from `spacingCm`.
2. Sort crops by height; tallest on the **south** edge (user can set the bed's orientation).
3. Greedy placement, scoring each candidate spot: + touching a good companion, − touching a bad one, + same family together (rotation), − shading shorter plants.
4. Time-aware: a cell is free when its crop is finished, so succession plantings reuse space (this is what the artifact's date scrubber shows).
5. "Fill the bed": spread spare cells across the chosen crops in proportion, then re-run 3.
6. Pure function in `src/domain` (fits the studio rules: no RN/Firebase, full test coverage).

## 8. What's in your repos today

- `Zepira/plantdb` — Firebase Functions API (`/plants` with filters for type, light, water, zones, soil; `/climate-zones` reference data), seed JSON of 17 AU plants, Flutter front end. The best starting point for data.
- `Zepira/plant-app` (Nov 2025) — Expo Router + Tamagui starter, no plant features yet.
- `Zepira/Permaculture-Plantkeeper`, `Plantkeeper2`, `Plantkeeper`, `plant-keeper` — earlier attempts (Expo + forms; Amplify/GraphQL).
- None of it is in the `zepira-apps` monorepo yet.

## 8b. Prototype built (11 Dec 2026)

Repo **Zepira/plantkeeper-au** (private, standalone; Expo + React Native Web, web first). Decisions: new repo, SILO for postcode climate, same plant set as the original (19 plants), no Claude features in v1.

- Domain code (`src/domain`) is pure TypeScript with 13 tests: temperature-rule planting windows, jobs, zone label, bed layout (the original's companion chain + squarified treemap, plus a south-edge band for plants ≥ 1 m), fill-the-bed.
- Climate: **built 11 Dec 2026** for 2,637 postcodes from SILO 1995–2024 (min/max, frost days, rain, dew point, median first/last frost) at a point inside each ABS Postal Area. Lord Howe, Norfolk, Christmas and Cocos Islands are off SILO's grid and fall back to 9 BOM stations.
- Humidity: `humidTender` plants are kept out of weeks with mean dew point ≥ 20 °C (wet-season proxy for the fallback stations). Darwin capsicum/cucumber now Apr–Aug; Cairns tomatoes Mar–Sep.
- Plant expansion workflow, source rules and the next 40 plants: `docs/PLANT-DATA.md` in the repo. Data provenance: `docs/DATA-SOURCES.md`.
- Known gaps: day length (onions) not modelled; plant records unverified; arid rules too strict (Alice Springs gets no tomatoes or capsicum, though locals grow them in autumn and spring with shade); Perth tomatoes come out "most of the year".

## 9. Open decisions

1. Duplicate the Garden Planner to read its plant table and layout code?
2. Location layer: SILO computation (recommended) vs. 5 broad zones for v1.
3. Plant count for v1 and who checks the numbers.
4. Move PlantKeeper into the monorepo (and through `zepira-new-app` for scope, name and monetisation)?
5. "Ask Claude" features would need the Anthropic API from a server (Cloud Functions → Blaze + A$5 alert) — in or out of v1?
