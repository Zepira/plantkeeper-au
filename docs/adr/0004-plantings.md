# ADR 0004: Plantings, with their dates worked out rather than stored

- **Status:** accepted, 12 Dec 2026 (M2)
- **Refines:** `docs/PLAN.md` §4 (`gardens/{gardenId}/plantings/{plantingId}`). The place is the same, but some fields differ.

## Context

M2 puts plants into the areas drawn in M1. PLAN §4 sketches a planting as `areaId, plantId, varietyId?, count, layout: [{x, y, pinned}] or patch {x, y, w, h}, sowOn, plantOutOn, expectedPick [from, to], removedOn, status`.

## Decision

- **`users/{uid}/gardens/{gardenId}/plantings/{plantingId}`**, as PLAN §4 has it (`src/domain/plantings.ts`, zod-validated on read).
- A planting is one crop in one area with one planting date: `id`, `areaId`, `plantId` (a variety is its own plant id, as in D1), `method`, `plantedOn`, `sownOn?`, either `spots: [{x, y, pinned}]` (one per plant, so `count` = spots) or `patch: {x, y, w, h, pinned}` with a `count`, `removedOn?` and `succession?` (batches of one crop share an id).
- **Dates are worked out, not stored.** Sowing, first and last pick, and when the planting comes out follow from `plantedOn`, the method, the plant record and the postcode's climate (`care.ts` lifeOf). So `expectedPick`, `plantOutOn` and `status` aren't stored: they'd go stale whenever the plant data or the climate rules improve. `removedOn` records a person pulling a plant out early.
- **Positions are in cm in the area's own frame** (centre 0, unrotated), so moving or turning a bed moves its plants (PLAN §4).
- **Spacing circle = in-row spacing.** Two plants at their spacing just touch. Small crops (4 or more plants to a 30 cm square) are patches.
- **Saving:** the open garden's plantings load when it opens. Changes save 0.8 s after the last one, writing only the plantings that changed and deleting removed ones in batches. Deleting a garden deletes its plantings first (Firestore keeps sub-collections otherwise).
- **The one-time move:** on the first load after M2, the plan's chosen plants and amounts are auto-arranged into its chosen bed, and the plan records `placed: true`.
- **Rules:** owner-only, the id must match, known keys only, the required fields present, a date, a count of 1–2000, `spots` a list and `patch` a map. Tested on the emulator.

## Consequences

- Plantings from earlier years stay in the collection, so rotation can be checked ("the same family in this spot within 3 years").
- The plan document still holds the chosen plants and amounts: they fill the area editor's tray and Auto-arrange.
- Tasks (M3) hang off planting ids: a job's state is stored under `gardens/{id}/tasks/{key}`, keyed by planting, kind and date, and only ticks, snoozes, skips and the person's own jobs are stored; the jobs themselves are worked out each time. Harvest logs (M5) will do the same.
