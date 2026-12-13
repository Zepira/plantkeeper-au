# ADR 0008: One catalogue shared with the garden bed planner: the look group and ornamentals

- **Status:** proposed, 13 Dec 2026 (Alana chose one shared catalogue; this records how)
- **Follows:** ADR 0001 (the plant data model). **Departs from:** `docs/PLAN.md` §1, "Not (for now): ornamentals".

## Context

Alana is building a second app, a garden bed planner: a desktop-first 3D view of how a bed **looks** through the year (form, foliage, flowers, growth to maturity, sun and shade), for herbs, vegetables and ornamentals. It needs most of what a PlantKeeper record already holds (names, sizes, spacing, sun hours, frost, climate rules, pet safety, sources and verification), plus how the plant looks, plus ornamentals, which PlantKeeper doesn't plan.

Two ways to feed it: copy PlantKeeper's records into the planner and extend them there, or keep one catalogue and let the planner read it.

## Decision

### One catalogue, here

- `data/plants/*.json` stays the only place plant facts live. The planner reads the **built** catalogue (`src/data/catalogue.json`) and the pure domain modules it needs from a pinned PlantKeeper commit (it vendors them read-only). Plant data and schema changes are made here, as pull requests, never in the planner.
- Why shared, not copied: one set of sources, confidence and verification; a fix (a toxicity, a size, a frost rating) reaches both apps; Alana verifies each record once; the checks that keep the data honest (`plants:check`, no months, no northern advice, licences, release gate) run once.

### Schema v3

- **`look`**, a new optional group, tracked in `GROUPS` with its own sources and confidence like the others, not in `REQUIRED_GROUPS`: `form`, `foliage` (one to three colours, texture, variegated, autumn colour), `flowers` (colours, seasons, early/mid/late, showy; or null), `fruitDisplay`, `yearsToMature` (to the mature size already in `space`; fractions of a year for annuals), `growthRate`, `plantingSize` (usual nursery size, or `seed` for crops sown in place, an addition to the brief's list) and `model` (the planner's 3D asset id and growth stages). Flowering is **seasons, never months**, so the planner works months out from the bed's climate as PlantKeeper does for timing. `model` is an asset reference, not a fact, so it needs no source.
- **Ornamental kinds:** shrub, groundcover, grass, climber, succulent, tree, fern, bulb, perennial. The food-garden kinds are unchanged.
- **Food-only groups are optional for ornamentals.** `harvest`, `yield`, `kitchen` and `value` don't describe a plant grown for its look, so an ornamental may leave them out rather than carry invented values. They're filled when an ornamental is also eaten (prostrate rosemary). `life.firstPickYear` stays in the shared shape; for an ornamental it means the first year it flowers.
- **Two record schemas, picked by kind.** `PlantRecord` is a food-garden record, unchanged for PlantKeeper's engine and screens (harvest, kitchen and value always present; the food kinds only). `OrnamentalRecord` takes the ornamental kinds with the food-only groups optional. `CatalogueRecord` is either; `schemaFor()` / `parseCatalogueRecord()` choose by `identity.kind`. This keeps every existing PlantKeeper type and test as it was.
- **Versions:** a record with `look` is v3; v2 records (and people's own plants saved as v2) still validate.
- `plants:check` sources `look` like any other group when it's present (and wants a confidence for it), scans it for month names and northern orientation, and only requires `harvest` sources from an ornamental that has a harvest.

### PlantKeeper keeps working as it does

- `src/data/catalogue.json` holds every record. `src/data/catalogue.ts` exposes `RECORDS` (food-garden records only, what PlantKeeper uses) and `ALL_RECORDS`.
- The Seed workflow writes every record to `plantCatalogue`; PlantKeeper's `loadCatalogue` keeps only what `PlantRecord` accepts, so ornamentals never reach its screens. No new Firestore collection, rule or paid service.

## Consequences

- PlantKeeper's screens and engine are unchanged; the bundle grows by the ornamental records (about 90 records in all; ADR 0001's "revisit around 200" still holds).
- Ornamentals go through the same draft → check → report → verify workflow and the same "Unverified data" labels. `DATA-COVERAGE.md` gains a `look` column and shows food-only groups as not applying to ornamentals.
- Ornamental planting windows come from the same climate rules (`sowMin`, `growMax`, `frostTender`), so the planner can say when to plant them for a postcode.
- If PlantKeeper ever plans ornamentals, it widens `isFoodRecord` and handles missing harvest data: an ADR then.
- `docs/PLAN.md` §1 now notes the shared catalogue: PlantKeeper still doesn't plan ornamentals, but its catalogue holds them for the planner.
