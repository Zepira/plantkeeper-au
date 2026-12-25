# PlantKeeper: how much will the family eat? (consumption model)

_Drafted 12 Dec 2026. A guide that gets better each year, not a nutrition prescription. Feeds Plan → Feed my family (PLAN §6) and the Start here picks. Lives in `src/domain/consumption.ts` (pure, tested)._

## What the user gives us (all optional, editable any time in Settings)

- **Household:** people by age band (0–3, 4–8, 9–13, 14–18, adult, 70+), optional sex for the guideline serves, and an appetite slider (small, average, big eater).
- **Foods we eat** (changed 19 Dec 2026, ADR 0016): every food in the catalogue with an amount beside it, a week or a month, in the unit people think in (each, bunch, punnet, otherwise kg). Our estimate for the household shows in grey; a blank means "about that" and **"Don't eat" (0) leaves the food out**. Kept as kg a year in `answers.amounts`. _Before: a tick list with a little, some, loads, and a separate "We don't like" list. A plan still answered that way is read as before until its foods are changed; then its ticks are written out as amounts._
- **How we eat now:** *our usual*, *a bit more veg* (default), or *dietary guidelines*.
- **How we mostly eat** (added 18 Dec 2026): *meat most days* (default), *meat sometimes*, *vegetarian*, *vegan*. One tap, no amounts.
- **On our plate most weeks** (added 18 Dec 2026): tick and rank potatoes, rice, pasta, bread, sweet potato or pumpkin. No amounts.
- **Does this look right?** (added 18 Dec 2026): after the estimate is shown as one concrete picture ("about 9 kg of vegetables a week, roughly two full shopping bags"): *less*, *about right*, *more*.
- **Preserving (optional):** for foods that suit it, "we make…" (jam, chutney, passata or sauce, pickles, dried, frozen) with a rough number of jars or bags a year.
- **Their own amounts** (added 18 Dec 2026; since 19 Dec asked in the foods question itself, not a separate kg-a-year card): used exactly and kept out of the season-end feedback; 0 leaves the food out. `answers.amounts`.
- **Auto-calculate everything** (added 18 Dec 2026): on save, the plan is sized from the family (`whatYouNeed` autoPlan: aiming at as much as we can, capped per food by `usefulKg`).
- **Eating out / away:** *mostly home* (default), *about half*, *often out*.

_Built 18 Dec 2026 (`answers.ts` `diet`, `starches`, `looks`; `consumption.ts` steps 3a, 3b, 8a; Settings › About us). The legumes group is not built yet: it needs sourced baselines (DATA-GAPS)._

We deliberately don't ask how much meat, bread, pasta or rice the family eats: people can't estimate it, it reads like a diet tracker, and it predicts vegetable use only loosely. The three questions added on 18 Dec capture the parts that do matter.

## The algorithm

All numbers are kg of fresh produce per year, carried as **low / typical / high**.

1. **National baseline per food.** Per-person annual amount of each food Australians actually eat:
   - Main source: ABS *Apparent Consumption of Selected Foodstuffs* (CC BY 4.0), in grams per person per day by food, from retail sales. Latest 2024–25: about 181 g of vegetables per person per day, the lowest in the series.
   - Gaps by commodity: Hort Innovation *Australian Horticulture Statistics Handbook* gives supply per capita per fruit and vegetable (e.g. all vegetables 82.5 kg and all fruit 69.6 kg per person in 2024/25; apples 7.7 kg in 2023/24). It is copyright; use single figures as cited facts only, and ask Hort Innovation before using a full table (HQ task).
   - Herbs have no national figures. Estimate from typical use: about 3 g per fresh "handful" use × uses per week. Mark it as an assumption, low confidence.
   - Retail figures miss home-grown produce, food service and waste, so they are a floor; the "high" case allows for that.
2. **Person scaling.** Multiply by each person's share of an adult's vegetable and fruit serves from the Australian Dietary Guidelines table (e.g. a 4–8-year-old ≈ 4.5 ÷ 5.5 of an adult's vegetables), then by appetite (0.8 / 1 / 1.25) and eating at home (1 / 0.75 / 0.5).
3. **How we eat.** *Our usual* = the baseline. *Dietary guidelines* = scale each category up to the guideline serves (75 g veg, 150 g fruit per serve). *A bit more veg* = halfway.
3a. **Diet style** (revised 26 Dec 2026 from the Tufts study and the US guideline patterns it used; see "Evidence: diet style" below). Vegetables and fruit stay × 1.0 for every diet style: in the guideline patterns, going from meat to vegetarian to vegan doesn't change the vegetable or fruit amounts. What changes is the **protein swap**, so diet style drives a **legumes** group instead:
   - *Meat most days*: no extra legumes (beans and peas already sit in the vegetable baseline, 0.26 cups cooked a day per adult in the study's healthy diets, about 1¾ cups a week).
   - *Meat sometimes*: 0.5–0.75 oz-eq a day of extra beans, lentils and peas (the study's 60% and 40% omnivore mixes) ≈ **3–5 kg dry a year** per adult.
   - *Vegetarian*: 1.26 oz-eq a day with eggs and dairy, 1.53 with dairy only ≈ **8–10 kg dry a year** per adult.
   - *Vegan*: 2.02 oz-eq a day ≈ **13 kg dry a year** per adult.
   - Scaled per person like everything else. The kg figures are our conversion (1 oz-eq = ¼ cup cooked beans; a cooked cup taken as about 175 g; dry ≈ cooked ÷ 2.4), so low confidence. Soy foods and nuts make up the rest of the swap and are shown as "buy".
   - Legumes are a storage crop (dry, a year or more) but need a lot of ground for their weight, so on a small garden the app shows the need and says most of it is cheaper to buy; fresh beans, peas and broad beans count toward it.
   - The earlier assumed vegetable multipliers (× 1.1, × 1.25, × 1.35) are withdrawn. If Australian survey data shows vegetarians do eat more vegetables, add it back as a sourced figure.
3b. **Starch on the plate.** Potatoes, sweet potato and pumpkin compete with rice, pasta and bread, which the garden can't supply. Each growable starch's need is its baseline × a factor from the ranking: ranked first × 1.5, ticked × 1, not ticked × 0.25 (assumed, to verify). A rice-and-pasta household therefore needs far fewer potatoes than a potatoes-most-nights one. This matters most for the crops that take the most space.
4. **Every food, unless they say 0** (changed 19 Dec 2026, ADR 0016). Each food in the baselines counts at the estimate from steps 1 to 3, or at the household's own amount where they gave one. A food set to 0 is left out, and **nothing moves to the other foods**: the running total under the list shows the effect. Someone who answers nothing eats every food at our estimate, so the family's year and Feed my family work from the first day. _A plan still answered with ticks keeps the old rule until its foods are changed: only ticked foods count, and the share of unticked foods moves to them in proportion to their baseline with a **transfer factor of 0.6**._ Foods that can't be grown at the postcode (bananas in Hobart) keep their share and are shown as "buy".
5. **Amount preference** (plans still answered with ticks only). *a little* × 0.5, *some* × 1, *loads* × 1.75, then renormalise the category within ±25% of its total (loving tomatoes doesn't double your appetite).
6. **Preserving.** Adds kg from a conversion table (data, sourced): fresh kg per jar or bag for each preserve type (for example, jam ≈ 0.5 kg fruit per 500 ml jar; passata ≈ 1.5–2 kg tomatoes per litre; numbers to verify). Preserving also spreads use across the year (step 7).
7. **When in the year.** Weekly profile per food: flat by default; salads lean to summer, soups and roast veg to winter (a mild ±20% seasonal curve for the hemisphere). Storage crops (pumpkin, potato, onion, garlic, sweet potato) and preserves can cover weeks after harvest for their keeping time.
8. **Output.** Per food: kg per year and per week as a range, plus totals per category and "% of what the family eats that the garden could grow". Feed my family compares this with the garden forecast week by week:
   - **gap:** "plant more", or "a neighbour or friend might grow this"
   - **balance (a PlantKeeper rule, not a plant fact):** a crop that gives less than 1.5 kg a m² a year, counting all its rounds, is kept to about 1 m² (strawberries, asparagus, garlic, kale, rhubarb, parsley), so a low-yield treat doesn't take more ground than the vegetables that feed the family. Everything else may take up to 10 m². Tell me what I need and To cover more both use it, and To cover more stops suggesting a crop once that much is in the ground (`groundCapM2` in `family.ts`).
   - **What planting more would cover:** a suggestion counts only the weeks one more planting, put in at its next start, would crop in (`coverKg`). A shortfall outside the crop's season is named in `outOfSeason` (buy it, or keep some of the glut), not sized as ground to plant.
   - **Fill my garden** adds To cover more to the plan's own amounts, counted from the day the fill starts. It works out each crop's fair share of the free ground (`shareOut`), places each crop as one block of east–west rows (tall crops first, on the south side), then shares any leftover room in steps of about 0.5 m² (`fillGarden` in `pots.ts`; rows in `autoArrange`). Why rows: `docs/research/garden-layout.md`.
   - **surplus:** "share it, swap it, or preserve it", with preserving ideas for that food (later)
   _Built in M6 (`src/domain/family.ts`, Plan → Feed my family)._
8a. **Sanity check.** Show the total as one picture and ask *less / about right / more*: × 0.75, × 1, × 1.3 on every food (assumed). Stored as the household's own multiplier, shown in Settings, and replaced over time by step 9. A shopping bag is taken as about 4–5 kg (assumed).
9. **It learns.** Each season end, a 10-second check per crop: *too much / about right / not enough*, plus harvest logs and (once the expense tracker exists) what they still bought. Each answer moves that food's personal multiplier, pulled towards the table until there's enough data (shrinkage), and capped at ×0.25–×4. After a year or two the estimate is mostly theirs. _M6 asks the question on the Harvests page for each planting whose picking ended in the last 120 days and stores the answers on the plan (`feedback`); harvest logs tune the yield side (M5). The expense-tracker signal is later._

_18 Dec 2026: baselines added for peas, English spinach, rocket, bok choy, leek, celery, dill, watermelon, mandarin, orange, avocado, mango, banana, peach, blueberry and raspberry, as shares of their ABS groups (assumptions listed in DATA-GAPS)._

## Honesty rules in the UI

- Always a range and the word "about"; explain the basis in one tap ("Australians eat about 180 g of veg a day; your family ticked…").
- Never imply this is dietary advice; link to the dietary guidelines.
- Preserves and herbs are labelled rough.

## Tests (examples to write)

- A single adult who ticks everything on *our usual* ≈ the national baseline.
- Unticking half the vegetables raises the others but keeps the category total at 70–100% of before.
- Someone who answers nothing eats every food at our estimate; a food at 0 is left out and the others don't change (ADR 0016).
- Two lettuces a week is 41.6 kg a year at 400 g each, and reads back as 2; a ticked plan rewritten as amounts eats the same foods.
- A toddler's estimate < an adult's < a teenage boy's.
- *Loads* of tomatoes doesn't raise total vegetables by more than 25%.
- Passata at 20 litres a year adds about 30–40 kg of tomatoes.
- After three "too much" seasons for zucchini, the estimate falls but stays above zero.
- A vegan household's vegetable and fruit totals equal a meat-most-days household's of the same people; its legumes need is about twice a vegetarian household's, and a meat-most-days household has none beyond the baseline.
- Ranking rice first and not ticking potatoes cuts the potato need to a quarter; ranking potatoes first raises it by half.
- "Less" on the sanity check lowers every food by a quarter and never changes which foods are ticked.

## Check first: why the need line is low

_Checked 18 Dec 2026: no counting fault. Four people ticking every food on "our usual" come to about 4.8 kg of vegetables a week, close to the ABS figure (children eat less than adults). Feed my family's need line counts only the foods ticked: seven ticked foods gave 2.4–2.8 kg a week, plus a little from the 0.6 transfer of unticked foods. The line is now labelled "What you eat of the foods you ticked"._

A family's need showed as about 3 kg a week in the app (18 Dec 2026), against about 5 kg for four people at the ABS figure of roughly 180 g of vegetables a person a day. Before adding the new questions, confirm the cause: the line counts only ticked foods, unticked foods pass on only part of their share (the transfer in step 4), and the eating level may be *our usual*. Fix any counting fault first so the new inputs don't cover it up.

## Evidence: diet style (added 26 Dec 2026)

**The Tufts study:** Peters, Picardy, Darrouzet-Nardi, Wilkins, Griffin and Fick (2016), "Carrying capacity of U.S. agricultural land: Ten diet scenarios", *Elementa* 4:000116 (open access). It models how much US farmland each of ten diets needs: the current American diet, a healthier omnivore diet, four mixes of omnivore and vegetarian meals, and three vegetarian diets (egg-and-dairy, dairy only, vegan).

| Finding | Figure | Use for PlantKeeper |
|---|---|---|
| Land for a whole diet, per person per year | 0.13 ha (vegan and vegetarian diets, 0.13–0.14) up to 1.08 ha (current American diet): an eightfold spread | Context only: about 1,300 m² a person even for a vegan diet at farm yields. Supports the app's honesty rule that a backyard covers a share of vegetables, not the diet. |
| Where the land goes | In the current diet about 80% of cropland feeds animals; about 20% grows fruit, vegetables and grains for people | The saving from eating less meat is in feed and grazing land, which a home garden never supplies. Diet style barely changes what the garden needs to grow. |
| Best use of land | Dairy-vegetarian fed the most people (807 million); vegan fed fewer (735 million) than two of the mixed diets, because it can't use grazing land | Not relevant to a garden; don't tell users vegan needs the least space. |
| Diet design | Eight of the ten diets follow the 2010 US dietary guidelines and differ only in protein source | This is the useful part: see below. |

**From the paper's own Table 2** (daily intake per person, about 2,150 kcal; read in full 26 Dec 2026):

| | Current American diet | Healthy omnivore | Egg-and-dairy vegetarian | Dairy vegetarian | Vegan |
|---|---|---|---|---|---|
| Vegetables, cups | 1.56 | 2.79 | 2.79 | 2.79 | 2.79 |
| of which dry beans, lentils, peas | 0.11 | 0.26 | 0.26 | 0.26 | 0.26 |
| of which starchy vegetables | 0.46 | 0.80 | 0.80 | 0.80 | 0.80 |
| Fruit, cups | 0.86 | 1.92 | 1.92 | 1.92 | 1.92 |
| Protein group: beans, lentils, peas, oz-eq | n/a | 0.00 | 1.26 | 1.53 | 2.02 |
| Protein group: nuts, oz-eq | 0.77 | 0.67 | 1.89 | 2.29 | 2.29 |
| Protein group: tofu, oz-eq | n/a | 0.00 | 1.64 | 1.98 | 1.48 |
| Protein group: meat and fish, oz-eq | 5.37 | 4.66 | 0 | 0 | 0 |

Two things follow. Diet style changes nothing in vegetables or fruit; it changes the protein swap. And **eating to the guidelines matters far more than diet style**: vegetables rise about 1.8 times and fruit about 2.2 times from the current American diet to any of the healthy ones, which is what the app's "how we eat" setting (step 3) already models with Australian figures. The four mixed diets step evenly between healthy omnivore and egg-and-dairy vegetarian (beans 0.25, 0.51, 0.76, 1.01 oz-eq).

Land per person per year, from the text: 1.08 ha current diet, 1.03 with fewer added fats and sugars, 0.93 down to 0.25 across the five omnivore diets, 0.13–0.14 for the three vegetarian diets. Cultivated cropland, the kind a garden resembles, varies far less: 0.18 ha (current) to 0.12 ha (dairy vegetarian). Grazing land is 0.10–0.74 ha in the meat diets and nil in the vegetarian ones.

**The guideline patterns it draws on** (2010 Dietary Guidelines for Americans, 2,000-calorie level; kept as a cross-check): the vegan pattern keeps the same fruit (2 cups a day) and vegetables as the standard pattern, including about 1½ cups of beans and peas a week counted as vegetables. The protein group stays at 5.5 oz-eq a day; the vegan version fills it with about 1.9 oz-eq of beans and peas, 1.4 of soy products and 2.2 of nuts and seeds a day (about 13 oz-eq of extra beans and peas a week). The 2015 vegetarian pattern has about 6 oz-eq of beans and peas, 8 of soy and 7 of nuts and seeds a week at 2,000 calories.

**Limits.** The paper was read in full on 26 Dec 2026 (PDF supplied by Alana; open access, CC BY). The land split is taken from the text; the bars in its Figure 2 were not measured. Only one version of each diet was run, with yields and waste held constant. The study is US farmland at commercial yields, a closed system with no trade, and says its results are sensitive to how much cropland is assumed available. The patterns are American: check them against the Australian Dietary Guidelines, where legumes count in both the vegetable group and the meat-alternatives group, before these numbers are marked verified.

## Data to source (logged in the repo's `DATA-GAPS.md`)

Per-food baselines (ABS groups split by assumed shares since 13 Dec 2026; Hort Innovation's per-food figures if it permits), herb use assumptions, preserve conversions, seasonal curves, and which foods count as "storage". The serves table follows the 2013 guidelines until the revised guidelines are final (2027).
