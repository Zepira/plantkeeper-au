# PlantKeeper: the planner model (the best plan for this space, this family, this climate)

_Proposal, drafted 19 Dec 2026 by Claude. Not built, not decided. Evidence and the numbered rules (R1–R40): `docs/research/feeding-a-family-knowledge-base.md`. Sits on top of `docs/CONSUMPTION-MODEL.md` (what the family eats) and `docs/PANTRY-MODEL.md` (what can be kept). Building it departs from PLAN §6 and ADR 0013 in places, so it needs an ADR when Alana agrees the direction._

## 1. Where the planner is today

_Corrected 19 Dec 2026. The first draft of this section described a checkout 31 commits behind main and called things missing that were already built. This version is from the changelog and a read of `src/domain/whatYouNeed.ts`; a full re-read of the planner code is the first job of the planner work._

**Already built** (18 to 19 Dec):

- **The pantry** (ADR 0015): spare harvest goes on the shelf, in the fridge, freezer or jars and is eaten later; cover counts what's kept.
- **Sized by job:** staples to how long they keep in this house, gluts to the fresh weeks plus what's frozen or bottled, standing crops to their weeks in the ground. Nothing is proposed past what can be eaten or kept.
- **A cap with a reason:** "About 21 kg more zucchini than you'll eat or keep. Grow 3 instead of 6", with one tap to set it.
- **Auto-calculate everything:** the plan's counts sized from the family on each save.
- **The year engine** (`planYear.ts`): fills the beds for four seasons, then any month still short; crops in blocks of rows. Since 19 Dec it runs behind "Plan it for me" on the counts the chooser sets; Grow's old "Plan my year" button is gone.
- **Even it out:** tries a few changes and shows the ones that feed the family through more of the year, with the chart before and after.
- **Amounts per food** in place of ticks (ADR 0016).

- **Choosing for the space** (19 Dec, `src/domain/choose.ts`): the first cut of §4 and §5 below, for counts only. Each next plant is the one that adds the most useful food, weighted by shop price, for the ground and the seasons it holds it; nothing past what's eaten or kept; a little over for failed sowings; trees only in tree spots. It feeds the growing summary and "Plan it for me" (ADR 0016). It does not yet run the pantry per step, place plants, or take a goal from the person.

- **Harvests counted once** (19 Dec): Feed my family added an annual's one harvest three times, which is where most of the gluts in the chart came from. With that fixed and the chooser counting whole crops a year, a plan made for the space has about 1 kg a year with nowhere to go (it was 70 to 280 kg). The spring glut this model set out to fix by placing is mostly gone; what's left for placing is spreading sowings within a season.

- **Little and often** (19 Dec): in the growing summary's plan, crops picked daily or left standing are sown one at a time through the year rather than the whole count at each season's start. Lettuce went from 21 weeks of the year with next to none to 8 (the first weeks, before anything is ready); carrots come at about the family's weekly need from week 17 on.

**Still missing, as far as that read shows:**

| Today | Effect |
|---|---|
| When space runs out, the crop that gives the least for its room is halved, then dropped | The measure is kg for the ground, so heavy, cheap crops outrank salad leaves and herbs. Money value and weeks in the ground aren't in it |
| Value per m² exists (`src/domain/costs.ts`) but is shown in the Shed only | The planner can't answer "what saves the most money here?" |
| "How much to grow" is one share of every food: a taste, about half, as much as we can | A small garden grows a little of everything, not all of the few things worth the space |
| The Start here picks use a coarse value band and ignore the size of the garden | A courtyard and a big yard get similar picks |
| Counts are sized first, then beds are filled | The two can disagree; nothing trades one crop against another for the same ground at the same time |
| Even it out improves a plan that exists | It can't build the best plan from an empty garden |
| No goal beyond "feed the family" | No way to ask for "save the most" or "something fresh every week" |
| No allowance for failed sowings | A plan that just covers need falls short in an ordinary year |
| Yields: 33 of 71 food plants have one, on two bases; successions have an interval for 2 | Half the catalogue can't be compared; sowing gaps are a rule of thumb |

So the pieces that judge a plan are largely there (the pantry, cover, what's too much). What's missing is **one measure of "better" that includes value and time in the ground, and a way to build a plan by it from nothing.**

## 2. The idea in one paragraph

Treat the garden as **space × time**: every bed and pot is a strip of m²-weeks across the year. Treat each possible planting as a **block** that uses some of that strip and produces food in certain weeks. Score a whole plan by **what the family actually gets from it** (food eaten, money saved, weeks with something to pick), worked out by running the pantry over the year, so food nobody can eat or keep scores nothing. Then build the plan by repeatedly adding **the block that improves the score most per m²-week it uses**, until the space, the time the household has, or the benefit runs out. The user can pin anything; the planner works around pins and says what they cost.

Because a second zucchini adds almost nothing once the first covers the family's need, the same rule that picks high-value crops also stops gluts, spreads sowings and brings in staples only when there is room. No separate glut rule is needed (though hard caps stay as a safety net).

## 3. Inputs

**From the household** (most exist already)

- People, foods they eat and how much, how they eat, preserving (consumption model).
- How they keep food: cool spot, fridge, freezer, preserving, sharing (pantry model).
- **What matters most** (new; one question, three sliders behind it): *save money*, *grow the most food*, *something fresh every week*. Presets: "Save the most", "Feed us", "A bit of everything".
- **Time** (new): about how many hours a week. Default from the garden's size.
- **Experience** (exists as the beginner filter): sets the yield band (low for a first year).
- **Pins and bans** (new): "always 6 tomato plants", "never zucchini", "this bed is for flowers", "keep the lemon tree". *First form built 19 Dec 2026 (`choose.ts` `pins`, `answers.grow`): always (one first, wherever it fits) and never. Counts and bed-level pins not yet.*

**From the garden:** each bed's and pot's size, sun hours by season (the sun map), what's already planted and until when, where a trellis or fence is on the southern side, what the last crop's family was.

**From the postcode:** planting windows per crop, frost, day length, weekly temperatures (for keeping time and the autumn slowdown).

**From the catalogue** (per plant; several new or to be filled, all sourced):

```
yield.perM2PerCrop        [low, typical, high] kg, on one basis for every plant   (today: mixed bases, 27 of 54)
harvest.bedDays           days in the bed from transplant or sowing to first pick  (= days to maturity − tray days)
harvest.trayDays          days it can spend in a tray first (0 if sown direct)
harvest.pickWeeks         how long one planting keeps giving
harvest.holdsWeeks        how long it waits in the ground when ready               (pantry model)
harvest.stores / preserves                                                          (pantry model)
kitchen.job               daily | staple | glut | standing                          (pantry model)
value.retailAud           A$/kg, with source and date; ideally by season
space.footprint           m² charged per plant: spacing², or the trellis strip for climbers, or the start point for sprawlers
space.trellis             needs one | can use one | no
site.sunHoursMin          hard floor
care.minutesPerM2Week     rough effort
succession.interval       days, when it differs from pickWeeks
succession.catch          can share a slow crop's space when young (radish, lettuce, spring onion)
plan.cap                  most plants per household unless pinned (zucchini, cucumber, cherry tomato)
difficulty by climate     exists as beginner.score; needs a climate-dependent form (garlic in the subtropics)
```

## 4. The score

For one food in one week, the pantry loop already gives `fresh + fromStore + fromPreserves` (kg eaten from the garden, never more than need). Call it **eaten**. Then, over the year:

```
food      = Σ eaten kg                                  ÷ Σ need kg              (0–1: share of the family's need)
money     = Σ eaten kg × shop price that week           ÷ Σ need kg × price     (0–1: share of the veg bill)
variety   = Σ over weeks of (foods with fresh picking that week ÷ foods ticked) ÷ 52
score     = wMoney × money + wFood × food + wFresh × variety
          − wasteWeight × (surplus + spoiled kg) ÷ Σ need kg
          − rotation and difficulty penalties
```

- The three weights come from "what matters most" and sum to 1.
- **Diminishing returns are built in**: eaten can't exceed need, so the tenth lettuce in a week scores nothing.
- A small **first-amount bonus** per ticked food (the first 25% of its need counts 1.5×) gives variety before depth (R8) and puts one of each herb first (R3).
- Everything is carried as low / typical / high; the planner optimises on **low for beginners, typical otherwise**, and reports the range.
- **A buffer for failed crops** (decided 19 Dec 2026). Some sowings fail: slugs, a heatwave, a missed watering. The planner aims at `need ÷ (1 − allowance)`, with the allowance 10% by default and 20% for a first-year gardener (assumed; no source, to be replaced by the household's own harvest logs). Spare food inside that allowance is not counted as waste: in a good year it is what gets shared. Spare food beyond it is.
- **Sharing is not a goal** (decided 19 Dec 2026). Food given away adds nothing to the score. The app's wording for spare food stays "share, swap or preserve", since that is where a better-than-expected year goes.

## 5. Building the plan

**Step 0. Fixed things.** Lay down what's already in the ground and everything pinned. Reserve 5–10% of beds for flowers in gardens over about 10 m² (R32).

**Step 1. Candidate blocks.** For each food the family ticked (and close relatives, for gap-filling), each bed or pot where it fits (sun, size, pot volume, R29–R30), and each start week in its windows (every window, R21): a block of *n* plants. Block size is the **weekly unit**: enough plants to cover the family's need for one sowing interval (R9), or one plant for crops that give for months, or the storable amount for staples (R11). Climbers are offered only where a southern edge or trellis exists, at their trellis footprint (R26–R27); sprawlers at bed edges (R28); catch crops inside a young slow crop's space (R31).

**Step 2. Greedy fill.** Repeat:

1. For each candidate that fits in free m²-weeks and under the time budget, run the pantry for its food with the block added, and take the **gain in score ÷ m²-weeks used**.
2. Add the best one. Stop when the best gain is about nothing, or nothing fits.

This is where everything in the knowledge base falls out without special cases: herbs and leaves go first in a small garden (huge gain, tiny footprint); the second zucchini loses to a first cucumber; a potato block is taken only when higher-value blocks are exhausted or the goal is "most food"; a lettuce sowing three weeks after the last scores well and one in the same week scores nothing, so sowings spread themselves; a freezer makes extra tomato blocks worth something.

**Step 3. Fill the gaps.** For each bed, find runs of 6 weeks or more with nothing in them (R23). Try follow-on blocks there, preferring a different family (R25) and tray-raised seedlings that can go in the day the bed clears (R24). If nothing scores, propose a green manure. Then look at the year: for each run of weeks where the score's food part is lowest (the hungry gap), try blocks whose picking lands there (standing and stored crops, R20), even at the cost of swapping out the weakest block elsewhere.

**Step 4. Improve.** A few passes of cheap swaps: move a block a week or two either way; swap two blocks between beds; replace the weakest block with the best unused candidate. Keep a change only if the score rises. Stop after a fixed number of passes so the result is quick and repeatable.

**Step 5. Check and explain.** Run `src/domain/checkPlan.ts` over the result. Attach to each block its reason, from what made it score: "saves about A$6 a week in salad leaves", "fills your September gap", "keeps until August in your garage".

**Why greedy, not a solver.** The score is close to "diminishing returns" in shape, which is the case where greedy choice is known to do well. It is fast enough to re-run on every drag (a few hundred candidates × a 52-week loop for one food), it is deterministic (the same inputs always give the same plan, which tests need), it has no dependency, and each step can be explained to the user. A linear-programming solver would do a little better on paper and could explain nothing. If greedy plans turn out visibly poor, Step 4 is where to add effort.

## 6. Flexibility for the user

- **Suggest, don't impose.** The result shows as suggestions in Grow's panel, as now. "Plan it for me" places them; undo takes it back.
- **Pins.** Anything the user places or edits is pinned. The planner re-plans the rest around it.
- **The cost of a choice, said kindly.** "Six zucchini is about 40 kg more than you'll eat. Two would free 3 m² for beans and salad, worth about A$180." One tap to accept, or ignore it.
- **What if.** Sliders for the three weights and for hours a week, with the headline numbers updating: cover of need, A$ saved a year, weeks with something to pick, kg with nowhere to go, hours a week.
- **Three ready-made plans** from one garden, side by side: *Save the most*, *Feed us*, *A bit of everything*.
- **Space tiers as plain guidance** (they fall out of the score, but people like to be told): *pots and windowsills* → herbs, leaves, cherry tomato, chilli, spring onion; *a bed or two* → add a trellis of beans or cucumber, one zucchini, silverbeet and kale, garlic; *four to eight beds* → add brassicas, carrots, beetroot, leeks, a pumpkin on the edge; *more* → potatoes, onions, sweet corn, storage pumpkins, fruit trees on the fences.
- **Monthly, not yearly** (from Huw Richards): the plan reads as "this month: sow these, plant these, pull these", which Home already does from plantings.

## 7. What changes in the app

1. **Grow's suggestions** come from this planner instead of `whatYouNeed`'s counts. The panel says why for each.
2. **Feed my family** gains the three headline numbers and the "what if" sliders; "Even it out" in the pantry model becomes "re-plan".
3. **Welcome and Settings** gain "what matters most" and "time a week"; the ambition question (a taste / about half / as much as we can) becomes the space the family gives over, not a multiplier on need.
4. **Start here** picks come from Steps 0–2 run on a notional small garden when there is no garden yet, so the first picks already reflect value and space.
5. **Phones** get the same suggestions as a list; only dragging is big-screen.
6. **Plan health** keeps its checks; the cap-with-a-reason message comes from the score.
7. **Nothing stored changes shape** except new answers and pinned flags on plantings (a rules block for Alana to merge).

## 8. Order of work (each a small, finished step)

_Superseded in part on 19 Dec 2026: the journey comes first, on today's engine, and the planner is swapped in behind it. The order now followed is in `docs/adr/0016-guided-flow-and-amounts.md`. The steps below are the planner's own, in their order._

0. **Data first.** One yield basis for every food plant; bed days, tray days, sourced A$/kg, footprint, caps. Without this nothing below can be trusted (see `docs/DATA-GAPS.md`).
1. **Need-line check:** done, 18 Dec.
2. **A quick win before the big build:** when space runs out, cut by value per m² per week rather than kg for the ground. The cap on gluts is already built.
3. **Pantry:** built (ADR 0015).
4. **The score** as a pure function with tests, shown on Feed my family for the user's current plan. Useful by itself: people can see their own plan's numbers.
5. **Candidate blocks and the greedy fill**, behind "Plan it for me". Tests from the rules (below).
6. **Gap filling and the improve passes.**
7. **Pins, reasons, what-if sliders, three ready-made plans.**
8. **Learning:** season-end answers and harvest logs adjust yield bands and need (exists in part).

## 9. Tests to write (from the rules)

- A family of four with two 40 cm pots gets herbs and salad leaves, never potatoes (R4, R5).
- The same family with 60 m² gets potatoes and pumpkin only after leaves, tomatoes and beans are placed, unless the goal is "most food".
- Adding a third zucchini to a family plan doesn't raise the score (R1, R13).
- Lettuce is placed as several sowings a sowing-interval apart, never one (R9, R17).
- With no freezer, the plan has fewer tomato plants than with a chest freezer (R12).
- A Melbourne plan sows hungry-gap crops in late summer; a Darwin plan has wet-season crops (R20).
- No bed is empty for 6 weeks in the growing season when any candidate fits (R23).
- A pinned planting is never moved or removed; the reported cost of a pin is the score with it less the score without.
- "Save the most" and "Feed us" give different plans for the same garden, and each scores higher on its own goal.
- The same inputs give the same plan twice.
- Low ≤ typical ≤ high for every headline number.
- A plan's weekly minutes never exceed the time the household gave (R33).

## 10. Decisions (Alana, 19 Dec 2026)

1. **Nutrition:** look at what data exists before deciding whether it joins the score; expected to be hard to source. Findings: `docs/research/feeding-a-family-knowledge-base.md`, Part E.
2. **Prices:** collect real prices before launch; not urgent.
3. **Sharing** is not a goal and scores nothing. A small buffer for failed crops is built in (§4), and spare food in a good year comes from that.
4. **The planner never changes a plan without being asked.**
5. **Fruit trees and hens:** cards first, outside the score.
6. **Phones** wait until the desktop planner is good enough.
7. **The goal is the person's choice** (19 Dec 2026): save the most money, grow the most food, or a balance; asked in the welcome, Settings and on the summary. "Something fresh every week" from §3 is not a choice yet.
8. **The journey is reworked** into four guided steps: what we eat (amounts, with defaults filled in) → draw the garden → see the growing summary → "Plan it for me". See the ADR for the guided flow in `docs/adr/`.
