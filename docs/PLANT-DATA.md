# Plant data: what's there and how to grow it

## Where it stands (13 Dec 2026)

- **91 plants: 51 food-garden plants and 40 ornamentals.** The catalogue is shared with the garden bed planner (`docs/adr/0008-look-group-and-ornamentals.md`): schema v3 adds an optional **`look`** group (form, foliage, flowers by season, fruit display, years to mature, growth rate, nursery size, 3D model id) and ornamental kinds (shrub, groundcover, grass, climber, succulent, tree, fern, bulb, perennial). Every record now has a draft `look`. PlantKeeper's screens use only the food-garden records (`RECORDS` in `src/data/catalogue.ts`); ornamentals are for the planner.
- **The 40 ornamentals** are a Sydney (warm temperate) bed palette: 12 natives and 28 exotics. They rest mostly on Botanic Gardens SA's Plant Selector+, APS NSW, ANPSA, ABC Gardening Australia and the ASPCA list, and leave out harvest, yield, kitchen and value (prostrate rosemary keeps them, copied from Rosemary).
- **The 51 food plants** (48 from D1, plus sweet corn, broccoli and cabbage on 13 Dec 2026), one file each in `data/plants/<id>.json`, schema v3 (v2 still validates) (`src/domain/schema.ts`; decisions in `docs/adr/0001-plant-data-model.md`). The prototype's 19 kept their ids, colours and temperature rules; the rest are new: perennial herbs, easy high-value vegetables, rhubarb, asparagus, warrigal greens, lemon myrtle, and lemon, lime, fig, mulberry, apple, feijoa, passionfruit and strawberry.
- **All drafts.** Every record is `verified: false`. Claude drafted them from pages it read (mostly ABC Gardening Australia, Sustainable Gardening Australia, the ASPCA plant list and a few state department pages), cited per field group, with confidence set honestly (mostly medium or low). Many state department pages refused automated reading, so a person reading them can lift a lot of confidence.
- **Quality at a glance:** `docs/DATA-COVERAGE.md` (filled, sourced, verified and confidence for every plant and group). **What's missing or doubtful:** `docs/DATA-GAPS.md`.
- **Timing is rules, not calendars.** `climate.sowMin` (lowest monthly mean °C to sow or plant out), `growMax` (highest mean daily max before it bolts or stalls), `frostTender`, `humidTender`, `nightMax`, plus `chillHours` for fruit and `dayLength` for bulbs. `src/domain/windows.ts` turns them and a postcode's climate into planting windows; perennials and trees only need to establish (8 growing weeks) where they survive the frosts and get enough chill. No month lists anywhere in the data: months come from each postcode's climate.
- **Succession.** Several plantings of a crop go in as batches a few weeks apart (`src/domain/succession.ts`): by default about 60% of the crop's picking weeks apart (2–6 weeks), or `harvest.successionWeeks` when a record sets it (e.g. radish 2, lettuce 3). Batches only start inside the postcode's planting window.
- **Care is rules too.** `care[].when` is a stage offset, a repeat while a stage lasts, a season, a climate event or every N years; `src/domain/care.ts` turns them into dated tasks with seasons worked out from the postcode (`src/domain/seasons.ts`).

## The workflow: draft → check → report → verify

1. **Draft.** Write or change `data/plants/<id>.json`. Claude is fine for this. Copy the shape of an existing record or the fixtures in `src/domain/__tests__/fixtures.ts`. Rules (`CLAUDE.md`): facts only, in our own words; Australian names first; no month names and no northern-hemisphere orientation; cite a page you actually read for each group (`provenance.sources`), with `fieldSources` for a single value that comes from elsewhere; add any new source to `data/sources.json` with its licence and use; set `confidence` honestly; never set `verified: true`.
   - **Look** (schema v3): flowering is seasons, never months. `yearsToMature` is years from planting at `plantingSize` to the mature size in `space` (fractions of a year for annuals); `plantingSize.pot` is `seed` for crops sown in place. `model` is the planner's asset id and needs no source.
   - Good sources: state agriculture departments (Agriculture Victoria, NSW DPI, Queensland DAF, WA DPIRD, Tasmania NRE, NT), ABC Gardening Australia, Sustainable Gardening Australia, botanic gardens (Botanic Gardens SA's Plant Selector+ has sizes, habit, flower colour and flowering season in Australian seasons), ANPSA and APS NSW for natives, the ASPCA list for pets.
   - Cross-check only (never cite): Gardenate, Yates, The Seed Collection, PFAF web pages, FAO EcoCrop. Don't use: Practical Plants, the PFAF database, Permapeople.
   - Neighbours: `evidence` is `research` (a study you read), `practical` (spacing, shade, shared pests, water) or `traditional` (garden lore, phrased "said to…").
2. **Check.** `npm run plants:check` (also in CI): schema (food kinds against `PlantRecord`, ornamental kinds against `OrnamentalRecord`), ids, neighbours and guild plants exist, sources exist and may be cited, the required groups (identity, life, start, space, site, climate, care, harvest, safety; harvest only when an ornamental has one) are sourced, `look` is sourced and has a confidence when present, yields are sourced, no month names or northern orientation in growing advice. Then `npm test`: the care engine, plan checks, recommendations and reference calendar run on the real records.
3. **Report.** `npm run plants:report` rewrites `docs/DATA-COVERAGE.md`. `npm run reference` rewrites the engine-vs-calendar section of `docs/REFERENCE-CALENDAR.md`. Add anything doubtful to `docs/DATA-GAPS.md`.
4. **Verify.** A person checks the record against its sources (and ideally a second Australian source), fixes what's wrong, and sets `provenance.verified: true`, `verifiedBy` and `verifiedOn`. Only then does the app drop the "Unverified data" label. Then `npm run plants:build` (writes `src/data/catalogue.json`, `src/data/tips.json` and `src/data/learn.json`) and commit.

**Learn content** (`data/learn/course/NN-<id>.md` lessons, `data/learn/how/<id>.md` how-tos) follows the same steps: draft in our own words, list the sources read in `sources` (ids from `data/sources.json`, never a cross-check-only one), set `confidence` honestly (`low` with no sources), and leave `verified: false` until a person checks it and adds `verifiedBy` and `verifiedOn`. `plants:check` also checks that no month names or northern orientation appear and that every job kind on Today has exactly one how-to (`kinds: [...]`). The front matter keys are documented in `src/domain/learn.ts`; `diagram:` picks one of the drawings in `src/ui/Diagrams.tsx`.

To publish to Firestore (`plantCatalogue` only): Actions → Seed plants → Run workflow (Alana runs it; it builds first).

## Your own plants

People can add plants only they see (`users/{uid}/plants`, ids `own-…`): a variety of a catalogue plant (inherits everything, `identity.variantOf`) or a new plant from a few fields with defaults marked "estimated" (`src/domain/userPlants.ts`). A "Suggest this to PlantKeeper" review queue is a later step.

## Known limits

- Soil temperature is approximated by air mean temperature.
- The engine is too strict in the tropics and too generous in the subtropics against the reference calendar (`docs/REFERENCE-CALENDAR.md`); not loosened in D1.
- Garlic's need for a cold spell can't be expressed yet; there's no "clove" start method (garlic uses "division").
- Fruit tree varieties (chill per variety, rootstocks, pollination partners, ripening) are follow-ups (`docs/DATA-GAPS.md`, "Fruit tree details").
