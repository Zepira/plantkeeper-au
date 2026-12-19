# ADR 0013: Grow is the planner; Garden is the layout

- **Status:** accepted, 17 Dec 2026 (Alana's brief and answers)
- **Changes:** UX-PLAN §4 (Garden and Grow), §5d (planting in one view), §5e (picture view). **Follows:** ADR 0003 (gardens and areas), ADR 0004 (plantings).

## Context

On a big screen the Garden page did everything: drawing beds, the aerial photo and traced plans, the sun map, planting from a plants panel, a Picture view and a Year view. Grow was an older list of the plan's plants. Planning what to grow and building the garden's structure were mixed on one canvas, with the aerial photo under the plants.

## Decision

- **Garden is the layout only:** beds, pot gardens, pots, the house, sheds, paths, fences and trees, the aerial photo or traced plan, north, the ruler, snapping and the sun map. No plants panel, no Picture or Year view.
- **Grow is the planner** (big screens):
  - The same garden drawn as **beds without the photo or plan underneath**, a month at a time. Plants show at their stage that month: a small seedling when young, the plant itself when grown. Until a plant has its illustration it shows its icon; the seedling is a generic sprout.
  - A **Beds / Year** switch: Year is the year timeline that was on the Garden page.
  - A **panel on the right**: what's suggested for the family from the consumption model, with how many plants; the plan's plants with how many are planned and planted; adding any other plant; and what's in the garden in the month shown.
  - **Drag a plant onto a bed** to place what's still needed, arranged on the bed's **10 cm grid** at the plant's spacing (rounded up to 10 cm), nearest where it was dropped, as many as fit. Every 10 cm alignment of the cells is tried and the one that fits the most is used, so the count doesn't depend on the drop point, and the label under each bed ("room for 4") is worked out the same way. Leftovers stay in the panel. Undo takes it back.
  - **Drop on a pot garden** makes one pot per plant at the plant's pot size, next to where it was dropped.
  - **Planting date:** the month shown if the plant can go in then; otherwise its next planting time, and the panel says so.
- **Planned and planted:** a planting is planned until the person ticks it **planted** (from the planner or from Home's job). A planting whose day has passed without a tick shows as overdue. New optional field `planted` (boolean) on plantings.
- **Phones** keep the current Grow page for now: drawing and dragging are for big screens (UX-PLAN §4).
- **Later:** underplanting (a low crop under a tall one, sharing ground), noted in UX-PLAN §10.

## Consequences

- The Firestore plantings rule needs `planted` added to its allowed keys (`firestore.rules`, block marked NEW); Alana merges it by hand. Until it's merged, ticking "planted" fails to save for signed-in people.
- The Picture view's shadows by time of day go (the sun map on Garden still shows sun hours). Its month lists (to do, to pick, in flower) move to the planner's panel.
- Plants placed by drag are on a 10 cm grid; plants placed before stay where they are. Arrange-for-me and Fill my garden keep their own layout rules.

## Amendment (18 Dec 2026): jobs follow what's planted and a confirmed plan

- **Home's jobs come only from what is real or agreed.** A planting ticked **planted** gives all its jobs from then on (water, feed, pick, pull out), and no more sowing or planting jobs. A planting that is only planned gives just its **sowing and planting jobs**, and only once the garden's plan is **confirmed**; before that it gives none. Nothing planned shows as ready to pick.
- **Confirming the plan:** Home asks "Happy with your plan?" while some plantings are only planned and the plan isn't confirmed; "Confirm my plan" stores the day on the garden (new optional field `confirmedOn`, a date). Plan my year makes a new plan, so it clears the confirmation. (Since 19 Dec 2026, ADR 0016: Plan my year is replaced by Plan it for me, which clears it the same way.)
- **Ticking a planting job ticks the plants planted:** planting out, or sowing straight into the bed (not sowing into punnets: they aren't in the garden yet). Unticking takes it back. Once planted, the planting job leaves Home's list, so undo it from the planner's tick.
- **Placed by hand, and months (19 Dec 2026):** plants dragged or tapped onto a bed are pinned and Plan my year keeps them, but its question now says how many and offers "Start completely fresh" to take them out too (never planted ones). Plan health's "Plan N" takes out the extra planned plantings, hand-placed ones included, spread over the year's sowings. The panel counts the month shown as the month bar does (growing in that month, or able to start in it), and Plan my year tops up each month still short after its four seasons, unstaggered, to the plan's own counts only.
- **Consequence:** the Firestore gardens rule needs `confirmedOn` in its allowed keys, with a date check (`firestore.rules`). Published 19 Dec 2026, before the app went live (from then on `firestore.rules` is the whole live file, published with `npm run rules:publish`). Gardens from before this change lose their jobs until their plants are ticked planted or the plan is confirmed.
