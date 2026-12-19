# ADR 0016: A guided four-step journey, with amounts in place of ticks

- **Status:** direction accepted, 19 Dec 2026 (Alana's brief). **All four steps are built in a first form** (19 Dec 2026). Points marked **open** still need her answer; what's left is listed under each step.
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
- **Quick start as built:** 1 to 12 equal beds in five sizes (1.2 × 2.4 m first), in a row with 60 cm paths, long sides north to south, east of anything already there (`quickBeds`). **Pots** (19 Dec 2026): "I grow in pots" asks about how many pots there's room for (1 to 24) and how big (30, 40 or 50 cm), and makes a pot garden that size, south of anything already there (`quickPotGarden`); the plan then adds each pot, sized for its plant. A pot garden counts as a place to plant, so a pots-only garden goes through the summary and Plan it for me. The sun-map prompt isn't added.
- **For now** step 3 opens Feed my family and step 4 opens Grow, where Plan my year is, until their own steps are built.

- The Garden page as it is (draw, trace or find my plot), plus a **quick start**: "How many beds, and how big?" makes a row of equal beds in one go, and "How many pots?" does the same for a pot garden. The sun map prompt comes straight after, since the planner needs sun hours.
- A person with no garden yet can skip to step 3 and be told how much space their answers need (today's "Tell me what I need").

### Step 3. Our growing summary (built 19 Dec 2026)

- One page before anything is planted: **what this garden can give this family.** It is a dry run of the plan, worked out while the page is open and saved nowhere (`src/domain/summary.ts`, `src/ui/GrowingSummary.tsx`):
  1. **what to grow is chosen for the space** (`src/domain/choose.ts`, the first cut of the planner model): each next plant is the one that adds the most for the ground and the seasons it holds it, counting only food the family will eat or keep, weighted by shop price. Trees go only in fruit tree spots, never a raised bed;
  2. **quick crops go in a little and often** (19 Dec 2026, `sowLittleAndOften`): anything picked daily or left standing (lettuce, spinach, carrots, spring onions, silverbeet), and gluts that are over within six weeks (beans, peas, broccoli, cauliflower; never sweet corn, which stays in a block), when two or more grow at a time, is sown one at a time, evenly through the weeks it can be started: with four lettuce patches growing at once, one about every three weeks, not four on one day;
  3. Plan my year's engine fits the rest (tomatoes, potatoes and other crops that go in together) into the real beds and pots for four seasons, around them;
  4. Feed my family reads the result back.
- **It shows:** four headline figures (share of the vegetables you eat, weeks with something to pick, about what it's worth a year at shop prices, how many kinds in how much space); the year chart from Feed my family; what would be grown, best use of the space first, with how many at a time, kg and dollars a year; and what was left out, by reason (no room, needs a tree spot, needs the ground, doesn't grow here).
- **They can change things from here:** "Change what we eat" and "Change the garden"; the page works itself out again on return.
- **Tuned 19 Dec 2026, after the first runs:** foods that are cheap to buy (under A$5 a kg: potatoes, onions, carrots, pumpkin) wait until every dearer food has had its turn, whenever the goal leans to money; a first-year gardener is planned on the low yield; counts say "patches" where a crop is sown several to a square. The summary stays reachable from Feed my family once a plan exists.
- **What matters most** (built 19 Dec 2026, Alana's call): a new question, "Save the most money", "Grow the most food" or "A balance of both", in the welcome (after the goals), in Settings, and as a switch at the top of the summary, which works itself out again when it's changed. Money weighs shop value 0.8 to kilos 0.2 and makes cheap foods wait; food is the reverse, with nothing held back; a balance is 0.5 each, with nothing held back. Until a person chooses, it is read from their goals: "save money" alone is money, "feed the family" alone is food, otherwise a balance. Stored as `answers.priority`.
- **Sun** (built 19 Dec 2026): the dry run uses the sun map's estimate for each place to plant. A crop that needs more sun than the sunniest bed gets in summer isn't chosen (shade-tolerant crops are never held back), it's listed under "Need more sun than your sunniest bed gets", and the placing puts each crop in a bed that suits it.
- **What if you kept more?** (built 19 Dec 2026): a card works out, on request, what the same garden would cover with a cool store, a spare fridge, a chest freezer and bottling or drying. Where that changes little it says so: "it's the space, not the storage, that limits it".
- **Time a week** (built 19 Dec 2026): once the welcome has been answered, the plan stays within the ground that much time can look after, at 3.5 minutes a m² a week (the South Australian home gardens study): about 4 m² for 15 minutes, 17 m² for an hour, no limit for "more". The summary shows about how many minutes a week the plan takes, and says when it stopped for time, not space.
- **Why, and how it keeps** (built 19 Dec 2026): under each plant the summary says the main thing that earned it its place (a herb, dear to buy with its shop price, quick, a keeper, eaten a lot, or good use of the ground; and when a cheap food came last), and how the food keeps in this house, least work first (`src/domain/keeping.ts`, knowledge base rule R41): in the ground, a cool shelf (with curing days), the fridge, drying, freezing, then pickling and bottling. Times are for this postcode's warmth. A way the household hasn't said it uses is marked. Bottling and pickling are never offered for a food that keeps on a shelf for two months or more.
- **Pins (built 19 Dec 2026, a first form):** each plant in the summary has "Not this" (a food they'd rather buy; it stays on what they eat), and each one left out for room or sun has "Grow it anyway", which puts one in first wherever it fits, even where the sun map says it's too shady. Both are kept in the answers (`grow`: plant → always or never) and can be undone ("Let us choose", "Grow it again"). Not yet: a count ("always 6 tomatoes"), a bed kept for flowers. (The sun map is used since 19 Dec.)
- **Open (answered by building it):** "the growing summary graph we already have" was read as the Feed my family year chart.

### Step 4. Plan it for me (built 19 Dec 2026, on today's placing engine)

- **One button** on the summary page puts in exactly what the summary showed: the plan's plants and counts, the year's plantings as planned (not planted), and any pots it needs. It opens Grow on the result. The garden's plan is marked unconfirmed, so Home asks before giving jobs.
- **It never changes anything without being asked**, and never touches a plant that is in the ground, ticked planted or placed by hand. If plantings that are only planned would be replaced, it says how many and asks first.
- **Start completely fresh** (19 Dec 2026, as Plan my year had): when plants placed by hand aren't in the ground yet, the question says how many stay and offers to replace them too. Still never what's in the ground or ticked planted.
- Plants in the plan that aren't foods (flowers) stay.
- **Undo** (built 19 Dec 2026): after planning, the page stays, says how many plantings went in, and offers "See it in Grow" and "Undo", which puts back the plantings, the plan's plants and counts, and the garden as they were. It is offered until the person leaves for Grow.
- **Plan my year retired** (19 Dec 2026): Grow's planner button is now "Plan it for me" and opens the summary, so there is one way to plan the whole year from scratch, and it shows what the garden could give before it asks. The planner's own year engine (`planYear.ts`) still places what the summary chose.
- **Kept, on purpose (Alana's decision, 19 Dec 2026):** Fill my garden (adds only what's still to place, replaces nothing: useful after changing counts by hand), Fill my beds (one bed) and Make my garden (Tell me what I need, for someone with no garden drawn). "Re-plan around my changes" waits for the planner's score.

## Order of work

Each step ships by itself and leaves the app working.

1. **Done, 19 Dec 2026: amounts in place of ticks.** (The need-line check was already done on 18 Dec: no counting fault.)
2. **Done, 19 Dec 2026: the checklist and the quick-start beds and pots.** The doors are gone. Left for later: the sun-map prompt.
3. **Done, 19 Dec 2026: the summary page**, as a dry run.
4. **Done, 19 Dec 2026: "Plan it for me"**, with a first cut of choosing for the space (value for the ground and the seasons, capped by what's useful). The older buttons remain for now.
5. **Plant data** for the planner: one yield basis, bed days, unit weights, prices. The summary makes the gaps visible (carrot's yield, lettuce by the head).
6. **The planner's score and placing by it** (`docs/PLANNER-MODEL.md`): the chooser sets counts; where and when is still today's engine. (The spring glut seen on 19 Dec was mostly a counting fault in Feed my family, fixed the same day: each harvest was added three times.) Then retire the older buttons.
7. The goal question, pins, reasons, the what-if sliders, cards for trees and hens.

## Consequences

- The foods list is longer to fill than a tick list. Defaults, 0 for "don't eat" and "more" keep it short for people who don't care; it is the one place where extra effort makes the whole plan better.
- An earlier decision not to ask amounts (the consumption model, 12 Dec) is reversed for vegetables, fruit and herbs. It stands for meat, bread and pasta: still not asked.
- Totals now fall when foods are set to 0, since nothing moves to other foods. That is what the person told us; the running total makes it visible.
- Firestore: `answers` was at its cap of 20 keys, so "what matters most" raised the cap to 30 in `firestore.rules` (and the emulator's copy). **The live rules must be published before the web app is deployed** (`npm run rules:publish`, after this is merged), or saving answers fails for anyone who has answered everything.
- Four buttons become one, so their tests and docs move with them.
- Phones get the checklist and steps 1 and 3; step 2's quick start works there, drawing stays big-screen (ADR 0013).
