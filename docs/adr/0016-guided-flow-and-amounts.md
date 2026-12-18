# ADR 0016: A guided four-step journey, with amounts in place of ticks

- **Status:** direction accepted, 19 Dec 2026 (Alana's brief). **Step 1 and the checklist with quick-start beds are built**; the summary page and "Plan it for me" are not. Points marked **open** need her answer before their step is built.
- **Changes:** PLAN §6 (Feed my family), UX-PLAN (welcome, Start here, Grow), ADR 0006 (how need is worked out), ADR 0013 (Grow's suggestions). **Follows:** ADR 0015 (the pantry), `docs/PLANNER-MODEL.md`, `docs/CONSUMPTION-MODEL.md`, `docs/PANTRY-MODEL.md`.

## Context

The app is complicated and a new person isn't led through it. After the welcome questions they meet three doors (map my garden, tell me what I need, not yet), then separate pages for the garden, the planner and Feed my family, each with its own buttons: Fill my garden, Plan my year, Make my garden, Auto-arrange, Even it out. Nothing says what comes next.

The foods question was a tick list (tap through *some*, *loads*, *a little*). Since 18 Dec, Settings also had a card where a kg-a-year figure could be typed for a ticked food. Few people know their kg a year, the welcome never asked, and the planner is only as good as this number.

_This ADR was first drafted against a checkout 31 commits behind main, and numbered 0015. It was redone on current code on 19 Dec: it reuses `answers.amounts`, and the pantry (the real ADR 0015), sizing by job and Even it out are taken as built._

## Decision

One journey, four steps, shown as a checklist that stays in view until it's done (in place of the three doors). Each step can be reopened; nothing is locked.

### Step 1. About us and what we eat (built 19 Dec 2026)

- The existing questions stay: postcode, household, goals, experience, time, how we keep food, safety. **"Who's at home?" now comes before the foods question**, so the estimates beside each food are for the real household.
- **The foods question is a list with an amount for each food**, grouped as before (salad, cooking veg, roots and storage, fruit, herbs), in the welcome and in Settings:
  - a number and a unit, **a week or a month** (one switch for the whole list);
  - **our estimate for this household shows in grey**, so a person who doesn't know leaves it alone;
  - blank means "about that much"; **"Don't eat" stores 0** (this replaces both the tick and the "We don't like" list);
  - a running total at the bottom: kg of vegetables and of fruit a week from the foods listed, beside what Australians buy on average;
  - the six foods the household eats most of show in each group, the rest behind "Show more".
- **Units a person thinks in:** each (lettuce, cauliflower, avocado), bunch (herbs, rocket), punnet, otherwise kg. A food's unit and weight come from its plant record's price unit. Most vegetables are priced by the kg today, so they are asked in kg (a data gap, not a design choice).
- **Stored in `answers.amounts`, kg a year**, as the Settings card already did; no new key (answers is at its cap of 20). The unit and the week or month are how it's shown and typed, not stored: two lettuces a week is kept as 41.6 kg a year and reads back as 2. The separate kg-a-year card in Settings is gone; "Auto-calculate everything" stays.
- **The model:** every food in the baselines counts at our estimate unless the household gave an amount or said 0, and nothing moves between foods (consumption model step 4). Someone who answers nothing eats everything at our estimate, so the family's year, Feed my family and Tell me what I need work from the first day.
- **People who already answered with ticks** are read as before until they change the foods question. The first change rewrites the plan: "some" foods are left to our estimate, "loads" and "a little" are written out at 1.75 and 0.5 times it, unticked and disliked foods become 0, and amounts they already gave are kept. Their need falls a little, since unticked foods no longer push the ticked ones up.
- **The Start here picks** read "loads" and "a little" from an amount more than half as much again as our estimate, or under two-thirds of it; a food at 0 is never suggested.
- **Not done:** foods with no baseline (chilli, cherry tomato as its own food) can be given an amount, which marks them as liked for the picks, but they aren't in the family's year. Varieties a person added share their parent's estimate in the year but show the parent's full estimate in grey here.
- **Open:** is a week/month switch for the whole list right, or per food (herbs by the week, pumpkin by the month)? Built as one switch; nothing stored depends on it.

### Step 2. Our garden (checklist and quick-start beds built 19 Dec 2026)

- **As built:** the checklist (`src/domain/journey.ts`, `src/ui/GettingStarted.tsx`) is the page after the welcome in place of the doors, sits at the top of Start here, and is where Home leads until something is planned. A step is done when: there's a postcode and some answers; there's somewhere to plant; the summary has been opened this visit (or a plan exists); anything is planned. The summary and plan steps open once there's a garden.
- **Quick start as built:** 1 to 12 equal beds in five sizes (1.2 × 2.4 m first), in a row with 60 cm paths, long sides north to south, east of anything already there (`quickBeds`). Pots still go in through the map's pot garden; there is no pot quick start yet, and the sun-map prompt isn't added.
- **For now** step 3 opens Feed my family and step 4 opens Grow, where Plan my year is, until their own steps are built.

- The Garden page as it is (draw, trace or find my plot), plus a **quick start**: "How many beds, and how big?" makes a row of equal beds in one go, and "How many pots?" does the same for a pot garden. The sun map prompt comes straight after, since the planner needs sun hours.
- A person with no garden yet can skip to step 3 and be told how much space their answers need (today's "Tell me what I need").

### Step 3. Our growing summary

- One page before anything is planted: **what this garden can give this family.**
  - the year chart from Feed my family (need line, with what the space could supply);
  - by food: how much we eat, how much this garden can reasonably grow, and "grow", "grow some" or "cheaper to buy";
  - the headline numbers from the planner model: share of need, A$ saved, weeks with something to pick.
- **They can change things here:** an amount, drop a food, pin "we must have tomatoes", the goal (save the most, feed us, a bit of everything), time a week. The numbers update.
- **Open:** "the growing summary graph we already have" is read here as the Feed my family year chart. If it meant the kg-a-year list on Start here, or What you need's plant counts, the page keeps its shape and swaps the main picture.

### Step 4. Plan it for me

- **One button** that runs the planner (`docs/PLANNER-MODEL.md` §5) and lays out the whole year: what goes in which bed, when, what follows it. It shows the plan on Grow as planned (not planted) plantings, with the reason for each and Undo.
- It replaces Fill my garden, Plan my year, Fill my beds and Make my garden, and takes in auto-calculate and Even it out. Auto-arrange for one bed stays.
- After the first plan, the same button is "Re-plan around my changes". **It never changes anything without being asked**, and never moves a planting the person placed or ticked as planted.
- Home then runs the plan month by month, as now.

## Order of work

Each step ships by itself and leaves the app working.

1. **Done, 19 Dec 2026: amounts in place of ticks.** (The need-line check was already done on 18 Dec: no counting fault.)
2. **Done, 19 Dec 2026: the checklist and the quick-start beds.** The doors are gone. Left for later: a pot quick start and the sun-map prompt.
3. **The summary page**, from Feed my family's chart and numbers.
4. **"Plan it for me"**: one button over what exists (auto-calculate for the counts, Plan my year for the beds, Even it out for the gluts), in place of the separate ones.
5. **Plant data** for the planner: one yield basis, bed days, unit weights, prices.
6. **The planner's score, then its greedy fill** (`docs/PLANNER-MODEL.md`), swapped in behind the same button.
7. Pins, reasons, the what-if sliders, cards for trees and hens.

## Consequences

- The foods list is longer to fill than a tick list. Defaults, 0 for "don't eat" and "more" keep it short for people who don't care; it is the one place where extra effort makes the whole plan better.
- An earlier decision not to ask amounts (the consumption model, 12 Dec) is reversed for vegetables, fruit and herbs. It stands for meat, bread and pasta: still not asked.
- Totals now fall when foods are set to 0, since nothing moves to other foods. That is what the person told us; the running total makes it visible.
- Firestore: nothing new. `answers` is at its cap of 20 keys, so any later question needs the cap raised in `firestore.rules`.
- Four buttons become one, so their tests and docs move with them.
- Phones get the checklist and steps 1 and 3; step 2's quick start works there, drawing stays big-screen (ADR 0013).
