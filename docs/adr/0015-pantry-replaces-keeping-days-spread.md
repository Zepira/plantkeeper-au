# ADR 0015: The pantry replaces "spread a storage crop over its keeping days"

- **Status:** accepted, 18 Dec 2026 (Alana: "do steps 1–6" of `docs/PANTRY-MODEL.md`)
- **Replaces:** the rule in `family.ts` that spread a storage crop's forecast evenly over its picking days plus its shortest keeping time (`keepsDays[0]`), for foods flagged `storage` in the consumption baselines.

## Context

Feed my family compared each week's harvest with each week's need. A glut covered only the weeks it was picked, so 70 capsicum plants showed as covering 846 g of a 4.5 kg year while growing about 160 kg. Storage crops got a crude fix: their harvest was smeared across their keeping days, as if a pumpkin crop were eaten at an even rate whether or not anyone needed it, never spoiled, and never ran out. Nothing modelled freezing or bottling, or how much room a house has.

## Decision

- **A weekly pantry** (`src/domain/pantry.ts`): eat fresh; leave standing what can wait in the ground (`harvest.holdsWeeks`); put the rest away on a cool shelf or in the fridge (`harvest.stores`), then the freezer, jars or drying (`harvest.preserves`), as the household does them (`answers.keeping`); what's left is spare. The gap is filled from the store (oldest first), then from preserves (cooking-only preserves only up to `kitchen.cookedShare`), and the rest is bought. Past their keeping time, stores and preserves are counted as spoiled.
- **Keeping time from the postcode:** a cool spot follows the weekly mean temperature (+2 °C, 12–28 °C), a fridge is 4 °C, and every 5.5 °C above a crop's ideal cuts its life by about a quarter (an assumption, in DATA-GAPS).
- **Shared space:** shelf, fridge and freezer capacity from the household's answers, shared between foods with staples first.
- **Two years, the second reported:** the plan's harvest and need are run twice over, and the second year is reported, so stores carried over from last season count.
- **Covered** is now eaten fresh + from the store + from preserves. **Spare** is what had nowhere to go. The old spread rule stays only when `keeping` isn't passed (old callers and tests).

## Consequences

- Coverage rises for storage crops and for gluts a household freezes or bottles, and falls to honest numbers for gluts with nowhere to go.
- The figures are only as good as the storage data, most of which is low confidence and drafted from US extension sources (DATA-GAPS). The capacities are round-number assumptions.
- The chart can show where each week's food comes from (step 5), and plan health can warn about a crop grown beyond what can be eaten or kept (step 6).
