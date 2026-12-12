# ADR 0005: The harvest log is its own collection; forecasts are worked out

- **Status:** accepted, 12 Dec 2026 (M5)
- **Settles:** `docs/PLAN.md` §4, which left harvests as "`harvests/{harvestId}` … (or a journal kind; decide in M5)".

## Context

M5 lets people log what they pick and shows what each planting should give, as a range. PLAN §6 also asks for per-person calibration from those logs.

## Decision

- **`users/{uid}/gardens/{gardenId}/harvests/{harvestId}`**, a separate collection, not a journal kind. A harvest is a number to add up (`grams`) tied to a planting. A journal entry is required text. Keeping them apart keeps both schemas strict and lets the summary read one small collection.
- An entry is `id` (`h-YYYY-MM-DD-N`, so ids sort by date), `date`, `plantingId`, `plantId` (kept so totals by crop survive a planting being deleted), whole `grams` from 1 to 100,000, and an optional `note` of at most 200 characters (`src/domain/harvests.ts`, zod-validated on read).
- **Forecasts are worked out, not stored** (as with dates in ADR 0004). They come from the plant's yield block, the planting's count or ground, its picking window (`care.ts` lifeOf) and the person's calibration. So better yield data improves every forecast at once.
- **Calibration** is worked out from the log each time: for each finished picking window with something logged, the ratio logged ÷ typical forecast, averaged with 2 seasons' weight at 1 and kept within 0.25–3.
- **Honesty:** a forecast is always a range. Beginners see the low figure as the headline. A plant with no yield figure says so and shows only what was logged.
- **Rules:** owner-only, the id must match its pattern, known keys only, whole grams from 1 to 100,000, a short note. Tested on the emulator. Deleting a garden deletes its harvests first.

## Consequences

- Only 13 of the 48 plants have yield figures, all low confidence. The forecast is only as good as the yield table, which is its own data task.
- M6 (Feed my family) can spread each forecast over its picking window by week.
