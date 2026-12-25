# PlantKeeper: the pantry model (carrying harvests through the year)

_Drafted 18 Dec 2026. Research: `research/plantkeeper-storage-and-year-round-supply.md`. Extends `plantkeeper/CONSUMPTION-MODEL.md` (what the family eats) and PLAN §6 (Feed my family). Pure domain code: a new pantry.ts in src/domain, used by `family.ts`._

_Status 18 Dec 2026: steps 0–6 of the brief below are built (step 4: `family.ts` runs the pantry, ADR 0015; step 5: the chart, `yearSummary` and `runway`) (the need-line check and three questions; the storage fields drafted for the 54 food plants; "How we keep food" as `answers.keeping`). Steps 3–6 are being built in PR #84._

## The problem

The weekly chart shows a huge bulk for ten weeks and nothing in the others. Two causes:

1. **The plan is oversized in one season.** Nothing stops a plan from producing 90 kg in a week against about 3 kg eaten.
2. **Carry-over is barely modelled.** Today `family.ts` spreads a storage crop's forecast evenly over its picking days plus its shortest keeping time (`keepsDays[0]`). That isn't how storage works: you eat what you need, the rest sits in a store and runs down, and some spoils. Preserving (freezing, bottling) isn't in the supply side at all, and "a glut doesn't cover next month's gap" is hard-coded.

## How the household keeps food (new answers, Settings › About us)

All optional, with defaults for "a typical Australian house":

- **A cool, dark spot** (cupboard, under the house, garage): none / a shelf / plenty. Default: a shelf.
- **Fridge space for the garden**: a crisper / a spare fridge. Default: a crisper.
- **Freezer space**: a drawer (about 20 L) / half a freezer (60 L) / a chest freezer (150 L+). Default: a drawer.
- **We preserve**: freeze, bottle (passata, pickles, jam), dry. Default: freeze only.
- **We share or swap spare food**: yes/no (changes the wording for surplus, not the numbers).

## Data each plant needs (schema additions, all sourced)

```
harvest.holdsWeeks          how long it can wait in the ground or on the plant once ready  (leek 12, carrot 8, kale 10, lemon 12, lettuce 1)
harvest.stores[]            { where: 'cool-dry' | 'cold-moist' | 'cold-dry',
                              idealC, keepsWeeks: [low, high] at ideal, cureDays, lossPctPerMonth, bestVarieties? }
harvest.preserves[]         { how: 'freeze' | 'bottle' | 'dry' | 'pickle',
                              keepsMonths, kgFreshPerUnit, unit: 'L freezer' | '500 ml jar' | '100 g dried',
                              goodFor: 'cooking' | 'any' }
kitchen.cookedShare         share of the family's use of this food that is cooked (tomato 0.5, lettuce 0, pumpkin 1)
kitchen.job                 'daily' | 'staple' | 'glut' | 'standing'   (research §3)
```

`keepsDays` stays as the fresh, in-the-fridge life. Record storage varieties (Jarrahdale and Queensland Blue pumpkin, brown onions, late potatoes).

## Space in the house (built: `src/domain/pantry.ts`)

Assumed, round numbers to tune: a shelf holds about 40 kg and "plenty" about 250 kg; the crisper about 5 kg and a spare fridge about 50 kg; a freezer drawer 20 L, half a freezer 60 L, a chest freezer 150 L. Space is shared between foods, staples first, then standing crops, gluts and daily picks. Jars and drying have no space limit.

## Keeping time for this household

```
storeTempC(week)   = clamp(postcode mean temperature that week + 2, 12, 28)     cool, dark spot indoors
                   = 4 for a fridge
factor             = 0.75 ^ ((storeTempC − idealC) / 5.5)                        never above 1
keepsWeeksHere     = keepsWeeks × average factor over the weeks after harvest
```

So pumpkins picked in autumn keep through a Melbourne winter but not a Darwin one, and potatoes without a spare fridge keep about 6–10 weeks. It is a rule of thumb: carry low and high through, and say "about".

## The weekly loop (per food, 52 weeks, for each of low / typical / high)

```
for each week w:
  H        = harvest forecast this week
  ready    = H + what's still holding in the ground from earlier weeks (not past holdsWeeks)
  need     = the family's need for this food this week (consumption model)

  1. eat fresh        fresh  = min(need, ready)
  2. leave standing   if the crop holds: carry (ready − fresh) forward in the ground
  3. else put away    spare = ready − fresh, routed in this order, each up to its capacity:
       a. store       if the food has a store the household has (cool spot, fridge): add a batch dated w
       b. preserve    if the household uses a method the food has: add a batch, converted by kgFreshPerUnit,
                      limited by freezer litres or jars left
       c. surplus     whatever is left: "to share, swap or compost"
  4. fill the gap     gap = need − fresh
       from store     oldest batch first, any use
       from preserves oldest first, but only up to need × cookedShare when goodFor = 'cooking'
       bought         whatever is still missing
  5. age the stores   batches lose lossPctPerMonth; batches older than keepsWeeksHere (or keepsMonths) are
                      written off as "spoiled" and counted
```

Outputs per week and per food: `fresh, fromStore, fromPreserves, bought, surplus, spoiled, inStoreKg, inFreezerL`. The headline "your garden covers about X%" becomes `(fresh + fromStore + fromPreserves) ÷ need`. Run the loop for two years and report the second, so stores carried over from last season are counted.

Capacity is shared across foods: route week by week in order of value (staples before gluts) so tomatoes don't fill the freezer before the beans arrive.

## The chart

- **Bars, stacked, up to the need line:** eaten fresh (dark green), eaten from the store (ochre), eaten from the freezer or jars (terracotta). The gap above them to the need line is what you'd buy.
- **Spare** above the need line in pale green, but **the axis stops at about twice the need**. A bar that goes past it is cut with a label ("+86 kg spare"), so one glut no longer flattens the rest of the year.
- **A thin line for what's in the pantry** (kg in store plus freezer), on its own small strip under the chart, so you can watch it fill in autumn and run down.
- **Under the chart, three plain sentences:** "Covered 31 of 52 weeks." "Your hungry gap is September to early November." "About 140 kg has nowhere to go in March and April."
- Tap a week: the numbers by food, and what's in the store that week.
- A **By food** row gains a runway: "Pumpkin: picked April, lasts until about late August".

## Planning with it

1. **Size by job.** Daily crops: plantings spaced to match weekly use. Staples: `weekly use × keepsWeeksHere ÷ yield`. Gluts: fresh need over the window, plus only what the freezer and jars can take. Standing crops: weekly use over the holding window.
2. **A cap with a reason.** When a plan grows more than can be eaten or carried, plan health says so: "This is about 60 kg more zucchini than you'll eat or freeze. Grow 2 plants instead of 6, or plan to share."
3. **Even it out** (one button on Feed my family): proposes changes ranked by weeks of cover gained: spread sowings, swap part of a glut crop for a staple or a winter crop, add a standing crop for the hungry gap, pick a long-keeping variety. Each proposal shows the chart before and after. **Built** (`src/domain/evenOut.ts`, 19 Dec 2026): spread, shift (less of a glut now, some for the gap), swap and gap crop, each scored by rerunning the pantry year (weeks covered, then kg eaten from the garden), dropped if it adds more spare than food eaten, one idea per food, at most three. Not yet: long-keeping varieties (no variety keeping data in the catalogue).
4. **Honest about small gardens.** If potatoes or onions can't be grown or kept in the space, say "cheaper to buy; use the pots for…" instead of planting three sad potato bags.
5. **Preserving ideas** (later feature) hang off step 3c: a surplus week links to what to do with that food.
6. **Today jobs** come from the stores: "Check the pumpkins for soft spots", "Use the last of the onions by mid-August", "Potatoes are starting to sprout: eat these first".

## Tests to write

- A pumpkin crop picked in April in Melbourne feeds weeks into winter and runs out; the same crop in Darwin is written off sooner.
- Nothing stored is eaten after its keeping time; spoiled kg is reported, never silently dropped.
- Total in = fresh + fromStore + fromPreserves + surplus + spoiled + still in store (conservation).
- With no freezer and no bottling, a tomato glut is surplus; with a chest freezer, it covers the cooked share of tomato need for months, and never the salad share.
- A household with a drawer freezer can't freeze 50 kg.
- Leeks left standing cover twelve weeks from one planting with no store at all.
- The chart axis never exceeds about twice the peak need; a clipped bar carries its label.
- Low never exceeds typical, which never exceeds high.

## Open points for Alana

1. Defaults: is "a shelf, a crisper, a freezer drawer, freezes only" the right typical household?
2. Should stores assume people actually weigh in and out, or run purely on the forecast until a harvest is logged? (Suggested: forecast, corrected by logged harvests, with a one-tap "we've run out" on each stored food.)
3. Do we count food given away as covered, wasted, or its own category? (Suggested: its own: "shared".)
4. The need line in the screenshot is about 3 kg a week. For a family that looks low against the ABS figure of about 180 g of vegetables a person a day. Decided 18 Dec 2026: check the counting first, then add three quick questions (how we mostly eat, starches on the plate, "does this look right?"); see `plantkeeper/CONSUMPTION-MODEL.md`.

## Brief for Claude Code (paste after reading the two docs)

Read `docs/PANTRY-MODEL.md` and `docs/research/storage-and-year-round-supply.md`. Show me a plan first. Then, one commit per step, with tests, docs and changelog in the same commit and an ADR for replacing the "spread over keeping days" rule:
0. Need line: find out why a family's weekly need comes to about 3 kg ("Check first" in `docs/CONSUMPTION-MODEL.md`) and tell me before changing anything. Then add the three questions and steps 3a, 3b and 8a from that doc, with its tests.
1. Schema: the harvest and kitchen additions above; fill them as drafts for every food plant with sources, lowest confidence where the only source is a cold-climate extension table; log doubts in `DATA-GAPS.md`.
2. Answers: "How we keep food", with defaults, in the welcome (skippable) and Settings › About us.
3. A new pantry.ts in src/domain: keeping time from the postcode climate and the weekly loop, pure, with the tests listed.
4. `family.ts`: use the pantry for supply, cover and surplus; run two years and report the second.
5. Chart: stacked fresh / store / preserves, clipped axis with labels, pantry strip, the three sentences, runway per food.
6. Plan health: the cap with a reason. Sizing by job in recommendations and "What you need".
7. Stop there. "Even it out" and store-based Today jobs are the next brief.

## Bought food in the pantry (added 26 Dec 2026)

Research: `research/plantkeeper-storage-methods-and-bulk-buying.md`. Most households can't grow their staples, so the pantry also carries food bought in bulk when it's cheap. Nothing new in the weekly loop: a purchase is a harvest with a date, a weight and a price.

**Data each food needs (as well as the storage fields above)**
```
harvest.stores[].place        'fridge-sealed' | 'fridge-dry' | 'cool-shelf' | 'warm-dry'   where it goes at home
harvest.stores[].never        e.g. ['fridge'] for whole pumpkin and sweet potato (chilling injury)
harvest.stores[].keepApart    e.g. ['apple', 'onion'] (ethylene, moisture)
harvest.stores[].sproutBand   e.g. [5, 25] °C for onions: keeps best colder or warmer than this
harvest.stores[].spaceLPerKg  how much room a kilo takes, for the capacity check
kitchen.energyKJPer100g       from the Australian Food Composition Database
kitchen.ediblePortion         share left after peeling, skin and seeds
buy.season                    months when it is cheapest locally, by state (to source)
buy.look                      what to look for when buying to store
```
Foods that aren't garden plants (dried lentils, beans, rice, oats) get a light record with the same storage and energy fields, so the cheapest energy can be shown honestly.

**Buy and store (in Grow and the Shed)**
1. Take the weeks where the family's need for a food isn't covered by the garden or the pantry (the "bought" part of the chart).
2. For foods that store, propose a purchase: `kg = weekly need × min(weeks it keeps in this house, weeks until the garden covers it)`, capped by free room in the right place.
3. Time it for the food's cheap season when that falls inside the gap.
4. Show where to put it, what to keep it away from, when it runs out, and the saving: `kg × (the price they usually pay − the bulk price) − expected spoilage`. Prices are the user's own or marked rough.
5. Buying it adds a batch to the pantry (source: bought). The chart gains a fourth colour, "from bought stores", kept visually apart from garden produce so the garden's share stays honest.

**Two measures, clearly labelled.** Cost per serve of vegetables is the headline. Energy per dollar is a second view for people aiming at cheap calories; it shows potatoes and sweet potatoes ahead among vegetables and dry staples well ahead of all of them.

**Jobs on Home** from bought stores, the same as for home-grown: check, use first, move to the fridge when the weather warms.

**Tests to add**
- A whole pumpkin is never routed to the fridge; a cut one is.
- Onions in a postcode whose cupboard sits at 15–20 °C get the short keeping time; the same onions with fridge space get the long one.
- A bulk suggestion never exceeds free space or the weeks the food keeps.
- Bought stores never count toward "your garden covers".
- With no price entered, the saving shows as rough, never as a firm dollar figure.

**Not yet:** price feeds, shop comparisons or farm-gate listings. People enter what they paid.

## Preserving rules (added 26 Dec 2026)

Research: `research/plantkeeper-preserving-methods.md`. Extends step 3b of the weekly loop.

**Safety class on every food (hard rule, tested)**
```
kitchen.acidClass             'high-acid' | 'acidify' | 'low-acid'
harvest.preserves[].how       'freeze' | 'bottle' | 'jam' | 'pickle' | 'ferment' | 'dry'
```
- `low-acid` foods may have `freeze`, `pickle`, `ferment`, `dry`. Never `bottle`.
- `acidify` foods (tomato, fig, mango, pawpaw, banana) may have `bottle` only with `needsAcid: true`, and the app always says so.
- Fresh vegetables, garlic or herbs under oil are never offered as a keeping method.
- The app names the method and links to a tested recipe. It doesn't publish its own processing times. Blanching times for freezing are fine (a quality step) and are sourced per food.

**More fields**
```
harvest.preserves[].kgFreshPerUnit   sourced per product (tomato: whole 0.7, passata 1.2, thick sauce 1.6 kg per 500 ml jar)
harvest.preserves[].blanchMin        for freezing
harvest.preserves[].condiment        true for jam, chutney, relish, pickles
harvest.preserves[].idealC           for dried goods and jars, so the warmth rule shortens their life in a hot pantry
```

**Capacity (household answers)**
- Freezer: litres, plus a daily limit of about 40 g of unfrozen food per litre of freezer per day, so a glut is fed in over days and the rest waits (or spoils) meanwhile.
- Jars: how many the household has or will fill in a season (default 20 for people who bottle).
- Fridge space for ferments: shares the crisper with stored roots.
- Fermenting is offered only in weeks when the postcode's indoor temperature is about 15–24 °C.

**Counting**
- Preserves cover only the cooked share of a food's need (already in the loop).
- Condiments are capped: they count toward need only up to a small yearly amount per person (figure to source), and the rest shows as "extra jars to share".

**Order of advice for a spare kilo:** keep it whole if it stores → freeze if there's room → the jar method allowed for its class → dry → share. The surplus-ideas screen shows this list per food with what it yields and how long it lasts.

**Tests to add**
- No low-acid food is ever routed to `bottle`, whatever the household answers.
- Tomato bottling always carries the added-acid note.
- A 20 L freezer drawer can't take more than about 0.8 kg of fresh food in a day.
- Forty jars of chutney don't raise "your garden covers" past the condiment cap.
- Dried tomatoes in Darwin are written off sooner than in Hobart.
- Sauerkraut isn't suggested in a week when the house sits above 26 °C.
