# ADR 0017: Care for the garden you have: ornamentals, natives and fruit on the phone

- **Status:** accepted, 19 Dec 2026 (Alana's brief and answers). Steps in `docs/GARDEN-CARE-PLAN.md`; G2 (schema v4) built 19 Dec 2026.
- **Departs from:** `docs/PLAN.md` §1, "Not (for now): ornamentals". **Changes:** ADR 0008 (ornamentals were only for the bed planner). **Follows:** ADR 0001 (plant data model), ADR 0004 (plantings), ADR 0013 (Grow is the planner; the phone keeps its own Grow).

## Context

PlantKeeper plans and cares for food. A real garden also holds hydrangeas, carnations, lilies, natives and fruit trees that were there before the app, and their owners have the same beginner questions: do I deadhead it, do I cut it back to the ground, when can I take cuttings? Alana's own garden has carnations, a young hydrangea, true lilies (Lilium) and calla lilies.

The catalogue already holds 47 ornamentals with draft care rules (ADR 0008), and the care engine already turns rules into dated jobs for a postcode. But `isFoodRecord` keeps ornamentals off every PlantKeeper screen, plantings must sit in a drawn bed or pot, and nothing knows that a plant was already growing before it was added.

Another session is building the big-screen planner (Grow, ADR 0013). This work is for the phone.

## Decision

1. **PlantKeeper cares for every plant in the garden,** not only food: ornamentals, natives, fruit, vegetables and herbs. It still **plans** only food: the growing summary, Plan it for me, Feed my family and the planner's suggestions stay food-only.
2. **Phone screens first** (Alana, 19 Dec 2026), in the same Expo app, tried on the web at phone size. The iOS and Android dev builds and push reminders come after the features work (PLAN M7).
3. **A quick list, the map optional** (Alana, 19 Dec 2026). A person adds a plant they already have by searching, saying where it is ("front garden", "blue pot") and roughly how old it is. Placing it on the garden map is optional and can happen later.
4. **Grow the catalogue, with a general-care fallback** (Alana, 19 Dec 2026). Claude drafts sourced, unverified records for about 60 common Australian garden ornamentals and natives, starting with carnation, Lilium and calla lily. A plant still missing can be added as the person's own plant with general care for its kind (shrub, bulb, perennial...), labelled "general care, not for this plant", and a "suggest this plant" request. No Claude call at runtime: care stays sourced data and rules (PLAN §6a.5).
5. **Answer the questions people ask.** Each record gets a short "care at a glance": deadhead or not, cut back or not and how far, when to prune, when and how to take cuttings, each with a yes, no or optional and a one-line reason, and "don't" advice where the mistake is common (don't cut lily stems until they yellow; don't prune a mophead hydrangea's buds in autumn). Seasons in the data, months worked out from the postcode, as for all timing.
6. **Care knows the plant's age and size.** Yearly jobs for established perennials repeat each year, a job can wait until the plant is big enough (cuttings from a small hydrangea), and a plant added as "established" gets this year's jobs at once.

### How it's stored (settled in G4, 19 Dec 2026)

- **No new Firestore path, but a small rules change.** The leaning was a place as an area kind. Built instead: **places are their own map in the garden doc** (`garden.places`, `Place`: id `place-…`, name, optional pots, sun hours and notes), beside `areas`. More than a dozen planner, map, shade and pot functions loop over every area by its geometry, and a place has none; keeping places apart means none of them change. A planting's `areaId` names an area or a place; Today and My plants look in both.
- **Rough age is `plantedOn`, set back:** new this year (today), 1 to 3 years (two years back) or established (three years, or younger when the lifespan is short: `establishedYears`), with `about: true` on the planting to say it's a guess. An annual is only ever new. Added plants are `planted: true`, so their jobs show at once.
- **`heightCm` on a planting** feeds the size gate (`ready.minHeightCm`).
- **Own plants** (`users/{uid}/plants`) can now be schema v4 garden plants cared for by their kind (`makeGeneralPlant`). The planner keeps only food ones.
- **Rules change** (`firestore.rules`, the whole live file): `places` on a garden (a map, at most 100), `heightCm` and `about` on a planting, schema v4 and `look`, `glance` and `problems` on an own plant. Rules tests cover each. Published with `npm run rules:publish` once the change is merged.
- **Domain:** `src/domain/myPlants.ts`: `addPlace`, `placesOf`, `agesFor`, `plantedOnFor`, `ageWords`, `addPlant`, and `myPlants()` (plants by place, each with care at a glance, the next job other than watering and feeding, and whether its care is general). `today.ts` takes any catalogue record and finds a planting's place.
- Catalogue changes go through the usual draft → check → report → verify workflow (`docs/PLANT-DATA.md`) and stay shared with the bed planner.

### The phone screens (G5, 19 Dec 2026)

- **Where My garden sits:** on the phone, the Garden tab opens **My garden** (plants by place), with a Map button to the drawn garden. On a wide screen Garden stays the map (the planner works there) and **My plants** is a sidebar link. The tab bar keeps its four places. Getting started offers "I have plants already: look after them".
- **Home** shows the jobs for every plant they have, food or not (`todayList` takes the whole catalogue plus their own garden plants), and opens on Today as soon as a plant is in the ground, not only once the plan is set up.
- **`addedOn` on a planting** (a date, set by Add a plant): a job dated before it isn't listed as missed. A rules change beside G4's.
- **A job timed by season has a window** (`until` on a care task and a job): the part of the season it names (early, mid or late summer: a third each), or the whole season. Home keeps it in "Still to do" until the window closes, not just two weeks, and shows "3 Dec to 30 Dec". A pest check keeps its single day. Home looks back 100 days for such jobs.
- **My garden's next job** looks back four weeks, as care at a glance does, so a window that opened lately (hydrangea cuttings) reads "now".
- **"Which one is yours?"** shows flower colours and a line on growth, flowering and height for each look-alike. Photos are still to come.
- **How-tos:** "Cutting back" (perennials, grasses, bulbs: leave bulb leaves until they yellow) takes the `cut back` jobs from Pruning; Deadheading gains "by type of plant".

### Schema v4 as built (G2, 19 Dec 2026)

- **`take cuttings`**, a new care kind, with `cutting`: softwood, semi-hardwood, hardwood, tip, root or leaf (required on it, refused elsewhere). Its how-to is `data/learn/how/cuttings.md`.
- **`{ flowers: 'start' | 'end', weeks, fromYear? }`**, a new `when`: each year as it starts or a number of weeks after it finishes flowering, from `look.flowers` (seasons in the order it flowers, and part) in the postcode's seasons. A food plant without `look.flowers` flowers about three weeks before each first pick. plants:check fails a rule timed this way on a record with no flowers and no harvest.
- **`ready: { minHeightCm?, note }`** on any care rule: the job carries the note; a planting whose height is known (`Planting.heightCm`, set in G4) skips it until it's tall enough.
- **`glance`**: `deadhead`, `cutBack` (with `howFar`: tidy up, by a third, by half, to the ground), `prune` and `cuttings`, each `{ answer: yes | no | optional, why }`, plus up to six `dont: { what, why }`. Sourced with the care group and scanned for months like other advice. plants:check: a yes or optional needs a care job of the matching kind (it holds the when), a no must have none.
- A record using any of these is `schemaVersion: 4`; v2 and v3 still validate.
- The care engine (`careTasksFor`) takes ornamentals: no picking, a life from planting to renew (perennials) or about 180 days (annuals, an assumption), yearly jobs from the rules. `glanceOf(record, climate, today, planting?)` answers each glance question with the next date it falls due for an established plant (three years in) or for a given planting.
- Not yet: look-alike groups for the "which one is mine?" picker, and catalogue variants with their own care; decided in G3 with real records.

### Added in G3 (19 Dec 2026)

- **Look-alikes:** `identity.lookAlike` groups plants people mix up by name (`lily`: Lilium, arum lily, calla lily, daylily; `hydrangea`: bigleaf and panicle). `lookAlikesOf()` lists a group for "which one is yours?"; plants:check wants two or more in a group.
- **Variants with their own care are their own records** (`hydrangea-panicle`), grouped by `lookAlike`, rather than a variant mechanism: their care, size and site differ too much to inherit.
- **Weed status:** `safety.weed` lists states where a plant is declared (law restricts planting, sale or moving it) and where it's an environmental weed. `declaredWeedIn(record, state)` lets the app hold back a declared weed; the white arum lily is declared in WA and SA.
- **Bulbs:** `bulb` is a start method and a nursery size.
- **While it flowers:** `{ every, unit, during: 'flowering' }` repeats a job through each year's flowering (deadheading carnations, lilies, callas).
- **Care at a glance says "now"** for a job that fell due in the last four weeks, so a window that has just opened (hydrangea cuttings in early summer) reads as now rather than next year. An established plant is three years in, or younger when its lifespan is short.
- **"While growing" for ornamentals** is spring to the end of autumn each year, not all year.
- **General care by kind:** `data/general-care/<kind>.json`, one per ornamental kind (care, glance, safe defaults, sources), checked by plants:check and built to `src/data/generalCare.json`. It is not a catalogue record. `makeGeneralPlant()` turns a plant the catalogue doesn't have into one of the person's own plants (`own-…`) cared for by its kind, labelled "general care for <kind>s, not for this plant", every group low confidence and unverified. Timing by flowering isn't allowed there (a kind has no flowering seasons).
- **A perennial ornamental runs to the longer end of its lifespan** (food perennials still use the shorter): a tulip that lasts 1 to 4 years isn't pulled out after one. A plant that flowers in all four seasons flowers all year (no empty flowering window).
- **60 more records** (19 Dec 2026): 24 natives, plus common shrubs, climbers, bulbs, perennials, succulents and trees, drafted in six parallel batches from Gardening Australia, ANPSA, APS NSW, ANBG, Plant Selector+, RHS, US extension pages and ASPCA. Weed status for agapanthus, pink jasmine, viburnum, freesia, alstroemeria, aloe and jacaranda.

## Consequences

- `docs/PLAN.md` §1 changes: ornamentals are cared for, still not planned.
- `RECORDS` (food only) stays for the planner, the summary and Feed my family; care screens use `ALL_RECORDS`. Screens that assume a harvest must not be reached from an ornamental.
- Schema v4 (G2): new care kinds, yearly timing tied to flowering, size gates, care at a glance, "don't" advice, and variants where care differs (mophead vs panicle hydrangea). v3 records keep validating. The bed planner vendors a pinned commit, so it picks this up when it chooses to.
- More records to verify. Each new record is labelled unverified in the app until Alana checks it.
- The white arum lily (Zantedeschia aethiopica) is recorded as declared in WA and SA and an environmental weed in Victoria, NSW and Tasmania (G3; WA's list still to confirm); the app should not suggest planting it there.
- The phone Grow and the big-screen planner don't change in this work, so the two sessions' files overlap little; shared files (`care.ts`, `today.ts`, `schema.ts`) are merged with care.
