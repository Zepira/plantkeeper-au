# ADR 0001: The plant data model

- **Status:** accepted, 12 Dec 2026 (D1)
- **Context:** `docs/PLAN.md` §6a, `docs/research/planta-yield-nutrition.md` §2 and §4, `docs/prompts/D1-PROMPT.md` steps 2–5.

## Context

Every date, care reminder, plan warning, yield estimate and recommendation in PlantKeeper comes from the plant records. The prototype's 19 records lived in `src/domain/plants.ts`: thin (temperature rules, days, squares), unsourced, and only editable by a code change. D1 needs rich, sourced, reviewable records that a person can check one at a time, and tooling that keeps them honest as the catalogue grows.

## Decision

### One file per plant, validated by a schema

- Each plant is `data/plants/<id>.json`. One file per plant keeps reviews and diffs small, and lets a person verify a record without touching code.
- `src/domain/schema.ts` defines the record with **zod** (pinned exactly). The schema is the single source of the TypeScript types (`z.infer`).
- `npm run plants:build` validates every file and writes `src/data/catalogue.json` (bundled with the app as the fallback) and the Firestore seed (`plantCatalogue/{id}`, written only by `scripts/seed-firestore.ts`, which Alana runs).
- The engine (`windows.ts`, `garden.ts`) keeps its small `Plant` shape. `toEnginePlant()` derives it from a v2 record, so the planting-window rules and their tests don't change.

### What a record holds

Grouped so that sources, confidence and coverage can be tracked per group:

| Group | Fields (short) |
|---|---|
| identity | `names.au` (Australian name first), `names.aliases`, `latin`, `family` (for rotation), `kind` (vegetable, herb, fruit, fruit tree, flower, bush food, green manure), `colour` |
| life | `cycle` (annual, biennial, perennial), `lifespanYears`, `firstPickYear`, `selfSeeds`, `deciduous` |
| start | `methods[]` (direct seed, punnet seed, seedling, crown, tuber, cutting, grafted tree) with `ok`, `beginnerFriendly`, weeks to transplant, sow depth, germination temperature and days, special needs (stratify, soak, light, scarify), notes; `beginnerMethod` |
| space | `spacingCm` (in row, between rows), `perSquare`, `squares` (30 cm squares, for the layout), height and spread, root depth, smallest pot (diameter and depth), `climbs`, `sill` |
| site | sun (full, part, shade-tolerant, with minimum hours), water (low, medium, high), soil pH range, frost hardiness, heat, wind and salt tolerance |
| climate | the engine's temperature rules (`sowMin`, `growMax`, `frostTender`, `nightMax`, `humidTender`), `chillHours`, `dayLength` |
| care | rules: `kind` (water, feed, mulch, prune, deadhead, pinch out, thin, pot on, repot, divide, stake or trellis, tie in, net, hand pollinate, side dress, chop-and-drop, cut back, renew, protect from frost, protect from heat, check for pests, harvest regularly), `when`, `howTo`, `why`, `skill`, `optional` |
| harvest | pick type (once, continuous, cut-and-come-again), days to first pick, pick weeks, signs, how, storage, keeping time |
| yield | `basis` (per plant per pick week, per plant, per m² per crop, per tree per year), low, typical, high (kg), years to full yield |
| permaculture | `layer`, `functions[]`, `zone` (0–2), guild companions, chop-and-drop suitable |
| neighbours | companions and keep-aparts, each with `why` and an **evidence level** |
| kitchen | edible parts, how families use it, `mealTags`, kid appeal, food group (for the family tick list) |
| value | `band` (low, medium, high), a rough retail range with its unit (kg, bunch, punnet, each), when and how it was estimated |
| safety | toxic parts, pet toxicity (dogs, cats, horses, chickens), notes for children |
| beginner | `score` 1–5 with a reason, common mistakes, a first-year note |
| tree (fruit trees only) | years to first fruit, pollination (self-fertile, partial, partner needed), dwarf or pot options, optional `varieties[]` (chill hours, rootstock and size, pollination group and partners, ripening season) |
| provenance | sources and confidence per group, `verified`, `verifiedBy`, `verifiedOn`, `notes` |

`when` in a care rule never names a month. It is one of: an offset from a stage (sowing, transplant, flowering, first pick, last pick, planting), a repeat while a stage lasts, a season, a climate event (dormancy, before the first frost, after the last frost, the hottest weeks, before the wet), or years after planting. Seasons are worked out from each postcode's temperatures (and wet and dry seasons from its rainfall in the tropics), so the same rule lands in different months in Hobart and Darwin.

### Sources and licences

- `data/sources.json` is the registry: id, title, publisher, URL, licence, and how we may use it (`source`, `starting point`, `cross-check only`, `don't use`). A record cites sources by id with the page URL and the date it was checked.
- Allowed uses follow `docs/research/planta-yield-nutrition.md` §4 and `CLAUDE.md`. `npm run plants:check` refuses a citation of a `cross-check only` or `don't use` source as the source of a value.
- **Facts only, in our own words.** No wording, charts or tables copied from any source.

### Sources are kept per field group, not per field

The brief asked for per-field sources. With about 48 plants and 80-odd fields each, per-field citations would be either padded or permanently incomplete. Sources and confidence are kept **per group** (the table above), with an optional per-field override (`fieldSources`) where one value comes from somewhere else. `DATA-COVERAGE.md` reports by group too.

Required groups (each needs at least one source to pass `plants:check`): identity, life, start, space, site, climate, care, harvest, safety. The others (yield, permaculture, neighbours, kitchen, value, beginner) are reported but not required yet.

### Evidence levels for neighbours

Each companion or keep-apart has an `evidence` level, which the UI shows:

- `research`: a published study supports it.
- `practical`: a physical reason (spacing, shade, root depth, shared pests or diseases, water needs).
- `traditional`: garden lore with no good evidence. Phrased as "said to" in the app.

### Claude drafts, a person verifies

- Claude may draft records, cite sources it actually read, and set `confidence` honestly. It never sets `verified: true`.
- A person checks a record against its sources and sets `verified`, `verifiedBy` and `verifiedOn`. Until then the app labels the record "Unverified data" and shows its sources.
- Anything doubtful goes in `docs/DATA-GAPS.md`. `npm run plants:report` writes `docs/DATA-COVERAGE.md` (plants × groups: filled, sourced, verified, confidence) so quality can be watched over time.

## Consequences

- Adding or fixing a plant is a JSON edit plus `npm run plants:check`, reviewable in a pull request.
- The bundled catalogue grows with the plant count (about 48 records is fine; revisit around 200, when loading it from Firestore only may be better).
- User plants (`users/{uid}/plants/{id}`) use the same schema, so the engine, checks and recommendations treat them the same way.
- The old `Plant` type stays as the engine's view; new engine code (care tasks, checks, recommendations) reads v2 records directly.
