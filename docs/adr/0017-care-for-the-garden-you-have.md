# ADR 0017: Care for the garden you have: ornamentals, natives and fruit on the phone

- **Status:** accepted, 19 Dec 2026 (Alana's brief and answers). Nothing built yet; the steps are in `docs/GARDEN-CARE-PLAN.md`.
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

### How it's stored (leaning, settled in G4)

- No new Firestore path and, if it works out, no rules change. Areas live as a map in the garden doc, so a **place** (an area with a name and no drawing) can hold plants that aren't on the map. A planting's existing `plantedOn` can carry the rough age ("planted about 3 years ago"). If G4 needs new planting fields, the `plantings` rules block changes and Alana merges it in the console before deploy.
- Catalogue changes go through the usual draft → check → report → verify workflow (`docs/PLANT-DATA.md`) and stay shared with the bed planner.

## Consequences

- `docs/PLAN.md` §1 changes: ornamentals are cared for, still not planned.
- `RECORDS` (food only) stays for the planner, the summary and Feed my family; care screens use `ALL_RECORDS`. Screens that assume a harvest must not be reached from an ornamental.
- Schema v4 (G2): new care kinds, yearly timing tied to flowering, size gates, care at a glance, "don't" advice, and variants where care differs (mophead vs panicle hydrangea). v3 records keep validating. The bed planner vendors a pinned commit, so it picks this up when it chooses to.
- More records to verify. Each new record is labelled unverified in the app until Alana checks it.
- Calla lily (Zantedeschia aethiopica) is, as far as Claude knows, a declared or environmental weed in parts of WA, SA and Victoria (to check against each state's list in G3); its record must say so, and the app should not suggest planting it there.
- The phone Grow and the big-screen planner don't change in this work, so the two sessions' files overlap little; shared files (`care.ts`, `today.ts`, `schema.ts`) are merged with care.
