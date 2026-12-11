# Plant data: what's there and how to grow it

## Where it stands

`src/domain/plants.ts` holds **19 plants**, the same set as the Garden Planner artifact it's modelled on, rewritten for Australia:

- **Timing is rules, not calendars.** Each plant has `sowMin` (lowest monthly mean °C to sow or plant out), `growMax` (highest mean daily max before it bolts or stalls), `frostTender`, `humidTender` (kept out of muggy weeks), optionally `nightMax` (tomatoes stop setting fruit on hot nights), `days` to first pick and `pickWeeks`. `src/domain/windows.ts` turns those plus a postcode's climate into planting windows. No month lists per zone, so one record works from Darwin to Hobart.
- **Space** is in 30 cm squares (the square-foot method in metric).
- **Every record is `verified: false`.** The numbers are general horticultural knowledge drafted for the prototype. The app says so.

The original artifact has no data source for its plants either: its 19 records are hand-written in the source. That's the realistic model here too: a small, curated, checked table.

## Adding a plant (the workflow)

1. **Draft** the record (Claude is fine for this) in the `Plant` shape in `src/domain/types.ts`.
2. **Check every number against two published Australian sources**, and record them:
   - State agriculture departments: Agriculture Victoria, NSW DPI, Queensland DAF, WA DPIRD, Tasmania NRE. Best for temperatures, days to maturity, frost tolerance and pests.
   - ABC *Gardening Australia* fact sheets, and Sustainable Gardening Australia. Good for home-garden practice, spacing and care.
   - Seed-packet data (Diggers, The Seed Collection, Eden Seeds, Yates) for days to maturity of a typical variety. **Use them to check numbers only. Never copy their text or sowing charts; they are copyrighted.**
3. Set `verified: { by, on, sources: [urls] }`.
4. **Run the window check** (below) and compare with the sources' own sowing months for the reference cities. If they disagree by more than a month, adjust `sowMin`/`growMax`, not the climate.
5. Add companions and keep-aparts only where a source states them, and phrase the reasons as "said to" / "reported to" unless there's evidence.

## Check against reference cities

`npm run windows` prints every plant's computed planting window for the nine BOM reference stations (Darwin, Brisbane, Sydney, Canberra, Melbourne, Scoresby, Hobart, Adelaide, Perth). Compare these with published sowing guides when you add or change a plant. A planned next step is to turn agreed windows into snapshot tests.

## Known limits of the rules

- **Humidity** is modelled with `humidTender`: those plants are kept out of muggy weeks, meaning a mean dew point of 20 °C or more (from SILO vapour pressure), or, for the stand-in stations that have no humidity normals, months with 150 mm+ of rain and mean nights of 20 °C+. Dew point 20 °C is a common "oppressive" threshold, not a crop-specific one; tune it per plant if sources disagree.
- **Day length** (onions, garlic) isn't modelled yet. Needed before adding onions.
- **Soil temperature** is approximated by air mean temperature.
- **Perennials** (mint, chives, lavender) are treated like annuals that start once.

## Next 40 plants (suggested order)

Most-grown home edibles in Australia first, then the companion ids the table already refers to.

1. Companions already referenced: onion, garlic, sweet corn, cabbage, fennel, rockmelon, sage
2. Cool-season staples: broccoli, cauliflower, kale, silverbeet, spinach, Asian greens (bok choy), peas, broad beans, beetroot, leek, spring onion
3. Warm-season staples: eggplant, chilli, pumpkin, climbing beans, watermelon, sweet potato, okra (tropics/subtropics)
4. Herbs: rosemary, thyme, oregano, dill, Vietnamese mint, lemongrass, Thai basil
5. Fruit and perennials for beds: strawberry, rhubarb, asparagus
6. Flowers: calendula, alyssum, borage, sweet pea

Before going past about 60 plants, consider a database: Firestore or Supabase with a JSON schema check in CI, so the table can be edited without a release.
