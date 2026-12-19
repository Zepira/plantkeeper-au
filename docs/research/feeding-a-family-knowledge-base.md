# PlantKeeper research: feeding a family from the garden (knowledge base and planning rules)

_Researched 19 Dec 2026 by Claude; nothing here is verified by a person or tested in a garden. Builds on `storage-and-year-round-supply.md` (storage, the four jobs, real households) and feeds `docs/PLANNER-MODEL.md` (the algorithm). Facts are restated in our own words and cited under Sources. Most numbers come from the US and UK: every one needs an Australian check before it is used as plant data. Figures marked **(unread)** come from a search summary, not the page itself._

## How to read this

- **Part A** is what the evidence says, in the order the planner needs it.
- **Part B** is the rules, numbered R1–R40, each written so it can become a test.
- **Part C** is what the three videos add.
- **Part D** is what we still don't know.
- **Part E** is nutrition; **Part F** is making food last on a budget (rules R41–R47).

---

## Part A: the evidence

### A1. What a home garden really yields

| Source | Where | Yield (kg per m² per year) | Notes |
|---|---|---|---|
| Csortan, Ward and Roetman 2020 ("Edible Gardens") | South Australia, 34 home gardens, median 49 m² | about 2.6 median; mean 2.7; 3.4 for vegetable, herb and mixed beds | Raised mixed beds were the most productive type |
| McDougall, Kristiansen and Rader 2019 | Sydney and Wollongong, 13 gardens, median 10.8 m² | 5.9 mean (2.0 to 15.5) | About twice the yield of Australian commercial vegetable farms per m² |
| University of Adelaide lawn-to-garden study (The Conversation, 2022) | Adelaide | measured range 0.24 to 16 | Vegetables for a 2.5-person household need about 21 m² at high yield, 67 m² at medium, 1,400 m² at low |
| Doiron 2009 | Maine, one garden, about 150 m² | about 2.5 | Tomatoes were the top crop by value |
| Huw Richards (video, Part C) | Wales, 125 m² including paths, tunnel and compost | about 5.6 across the whole plot; aims for 8–12 on the beds | Needs succession planting to get there |

**What to take from it**

1. **The gardener matters more than the crop.** Measured yields differ about 60-fold between gardens. Plan in three bands: **beginner 1–2 kg/m²/yr, typical 2.5–3.5, skilled and intensive 6 or more.** A new user starts in the beginner band and the harvest log moves them (the calibration in `harvests.ts` already does this per plant).
2. **Small gardens are worked harder and yield more per m².** In the Adelaide data, gardens under 20 m² gave a median 0.55 kg/m² per 30 days against 0.06 for gardens of 100–800 m². A small space is not a handicap per m²: it is the most productive kind.
3. **Area per person for vegetables.** Australians eat about 67 kg of vegetables a person a year (ABS apparent consumption, about 181 g a day). At 2.7 kg/m² that is about 25 m² of bed a person; at 5.9 kg/m², about 11 m². The Epic Gardening rule of thumb (9–19 m² a person) and the Jeavons "salad and soft fruit only" figure (about 19 m²) land in the same range. **A family of four needs roughly 40–100 m² of beds to grow most of its vegetables**, and far less to grow the valuable part.
4. **Calories are out of reach in a backyard.** A full diet takes about 370 m² a person on Jeavons' figures (60% of it growing compost and grain crops), and a person's calories from potatoes alone would need a similar area. The planner should never promise calorie self-sufficiency. It should optimise **vegetables, fruit, herbs and money saved.**

### A2. Money, water and time

- **Money:** 79% of the Adelaide gardens saved more than A$250 a year after running costs, and 65% paid back their set-up within 5 years. Retail value by garden type ran from about A$10 to A$65 per m² a year. In the Sydney study, inputs cost more than the retail price for 53 of 62 crops once everything was counted, and the benefit-to-cost ratio was 2.8 without labour and 0.6 with it. **Gardens save money only when labour is free and inputs are modest**, so set-up cost (raised beds, bought soil) belongs in the break-even the app already shows (`costs.ts`).
- **Time:** about 14 minutes per m² per 30 days in Adelaide (about 35 minutes a week per 10 m²); small gardens ran at about 28 minutes per m² per 30 days. The Sydney gardens took 6 hours per m² a year. The UK allotment diaries give 24 minutes of work per kg grown. **Plan on roughly 30–60 minutes a week per 10 m² of beds.**
- **Water:** about 52 L per m² per 30 days on vegetable beds in Adelaide; 17 L per kg grown in the UK diaries. Diggers' Clive Blazey estimated about 34,000 L a year for a 60 m² plot feeding one person.
- **Eggs** gave the best food yield per kL of water of any garden area in the Adelaide study. A hen lays 4–5 eggs a week and needs at least 1 m² of run.

### A3. Value per m²: which crops earn their space

Three published rankings (all US, old prices) use the same method: **yield per area × retail price**, sometimes less input cost, sometimes adjusted for time in the ground.

| Ranking | Top | Bottom |
|---|---|---|
| Cheap Vegetable Gardener (about 2009) | coriander, rocket, salad mix, chives, dill, lettuce, cherry tomato | potato, garlic, sweet corn, beetroot, broccoli, cauliflower, cabbage |
| Mel Bartholomew, *High-Value Veggies* (2016), value less inputs | herbs, parsnip, cherry tomato, garlic, heirloom tomato | potato, Brussels sprouts, capsicum, silverbeet, asparagus |
| National Garden Bureau score (yield, value and time in ground) | staked tomato, spring onion, leaf lettuce, zucchini | melons, winter squash, pumpkin |

**They agree:** cut-and-come-again herbs, salad leaves, cherry and staked tomatoes and spring onions are the best use of a small space. Potato, sweet corn, pumpkin, cabbage, cauliflower and broccoli are the worst. **They disagree** on garlic, parsnip, capsicum, silverbeet and parsley, because the answer turns on local price.

**An Australian sketch** (Claude's arithmetic: UK measured kg/m² × Australian supermarket prices from price trackers, December 2026; low confidence, for ordering only):

| Crop | Shop price, A$/kg | About A$ per m² per crop | Weeks in the bed | About A$ per m² per week |
|---|---|---|---|---|
| Herbs (15 g punnet about A$3.30) | about 220 | very high, but see below | — | — |
| Rocket, baby leaves | 28–42 | about 100 | 6–8 | 12–17 |
| Cherry tomato | 16–20 | 60–100 | 20–24 | 3–5 |
| Tomato | 8–9 | 40–45 | 20–24 | about 2 |
| Zucchini | 7 | about 40 | 12–14 | about 3 |
| Capsicum | 10–13 | 26–34 | 22–26 | 1–1.5 |
| Garlic (Australian) | 33 | about 16 | 28–32 | about 0.5 |
| Pumpkin | 3–4 | 9–12 | 18–22 | about 0.5 |
| Onion | 4 | 9–10 | 24–28 | about 0.4 |
| Potato | 2–2.50 | 5–7 | 14–18 | about 0.4 |
| Carrot | 1.70–2.50 | 2–3 | 12–16 | about 0.2 |

**Two things the rankings miss, and the planner must not:**

1. **Value stops at what the family will eat.** Herbs are worth A$200 a kg only for the few grams a week a household uses. The first basil plant replaces a A$3.30 punnet every week or two; the fifth replaces nothing. The right rule is "one or two plants of every herb you cook with, first", not "fill the bed with herbs". Every crop's value must be counted **only up to the family's need plus what they can keep** (the pantry model).
2. **Time in the ground matters as much as area.** A crop that earns A$40 per m² in 8 weeks beats one that earns A$45 in 24. Compare crops by **value per m² per week**, and count the weeks in a seedling tray as free.

### A4. Yield and time in the ground, per crop

Home-scale figures for planning ranges. Row yields are from Virginia Tech's home-garden table (converted), per-m² figures are measured UK own-grown yields (tiny samples), days are US extension figures, harvest windows are Clemson's, and per-plant figures are the videos' or Garden Clinic's (Australian, optimistic). **None is measured Australian data.** The app's plant records hold the working values; this table is for cross-checking them.

| Crop | Yield (home garden) | Days to first pick | Picking lasts | Job |
|---|---|---|---|---|
| Tomato (staked) | 1–3 kg a plant typical, up to 5–7 well grown; about 5 kg/m² | 55–120 from transplant | 5–12 weeks | glut |
| Cherry tomato | 2–4.5 kg a plant typical; 7–10 claimed | about 110 from seed | 12 weeks | daily |
| Zucchini | 3–12 kg per m of row (the widest range of any crop); 3–13 kg a plant | 45–55 | 4–8 weeks, peak in weeks 2–3 | glut |
| Cucumber (on a trellis) | 4–9 kg a plant claimed; 1.2–1.5 kg per m of row sprawling | 45–65 | 3–6 weeks | glut |
| Climbing bean | 0.9–1.5 kg per m of row; about 0.5–1 kg a plant | 55–70 | 3–6 weeks | glut |
| Bush bean | 0.45–0.75 kg per m of row; about 0.5 kg a plant | 50–60 | about 3 weeks | glut |
| Pea, snow pea | 0.3–0.9 kg per m of row; about 0.45 kg a plant claimed | 50–80 | about 3 weeks | daily |
| Lettuce (heads) | about 1 kg/m²; one head a plant | 30–65 | holds 1–2 weeks | daily |
| Salad leaves, rocket | 0.3–0.6 kg per m of row per cut; rocket about 3 kg/m² | about 28 | repeat cuts for 4–8 weeks | daily |
| Silverbeet | 1.2–1.8 kg per m of row | 40–65 | months | standing |
| Kale | 0.6–1.2 kg per m of row; about 2 kg/m² | 55–65 | 6 weeks to months | standing |
| Broccoli | 0.6–0.9 kg per m of row | 60–80 | main head, then side shoots for about 4 weeks | daily |
| Cauliflower | 1.2–1.5 kg per m of row | 45–80 | one cut | glut |
| Cabbage | 1.5–3.7 kg per m of row; about 1.8 kg/m² | 65–100 | holds about 4 weeks | standing |
| Carrot | 1–1.5 kg per m of row; about 1.1 kg/m² | 55–80 | holds 4–8 weeks | standing |
| Beetroot | 1.2–1.5 kg per m of row | 50–65 | holds 2–4 weeks | staple |
| Radish | 0.45–0.75 kg per m of row | 25–40 | under a week | daily |
| Spring onion | about 0.5 kg/m² | 60 or more | holds 12 weeks | daily |
| Leek | 0.75–1.5 kg per m of row; about 2.3 kg/m² | 75–120 | holds 12 weeks | standing |
| Onion | 1–1.5 kg per m of row; about 2.3 kg/m² | 90–120 from sets, longer from seed | one harvest | staple |
| Garlic | about 0.5 kg/m² | 140–160 or more | one harvest | staple |
| Potato | 1.4–2.7 kg a plant; about 2.6 kg/m² | 70–90 | one harvest | staple |
| Sweet potato | 1.2–1.8 kg per m of row | 90–105 or more | one harvest | staple |
| Pumpkin | 4.5–9 kg a plant; about 2.9 kg/m² | 85–130 | one harvest | staple |
| Sweet corn | 1–2 cobs a plant; about 0.7 kg/m² | 70–90 | under a week | glut |
| Capsicum | 3–5 large fruit a plant; 0.75–2.7 kg per m of row | 50–110 from transplant | 3–12 weeks | daily |
| Chilli (small) | dozens to hundreds of fruit a plant | 60–110 | to the end of the season | daily |
| Eggplant | 2–3 kg a plant claimed | 50–75 from transplant | about 6 weeks | daily |
| Strawberry | about 1 kg/m²; 25–50 plants a family | perennial, 3–4 years | — | daily |
| Basil, parsley, coriander | no home-garden figure found | basil about 28 | repeat cuts | daily |

### A5. Succession sowing

- **Starting intervals** (Johnny's Selected Seeds chart, US): baby leaves, radish and spinach every 7 days; head lettuce, Asian greens, peas, sweet corn and bush beans every 10; beetroot and rocket every 14; spring onion, carrot and cucumber every 21; zucchini and silverbeet every 30. The Epic Gardening video uses 3 weeks for carrots and monthly blocks of 8 for corn.
- **The rule behind them:** re-sow about as often as one sowing keeps picking. If a sowing is picked for H days, sow again every H days (NCAT).
- **Sow the weekly need, not the season's total.** A family that eats 7 lettuces a week plants 7 a week, not 50 at once (Epic Gardening). Per sowing: `plants = weekly need × interval in weeks ÷ yield per plant`.
- **Bookends:** first sowing at the last frost or the crop's minimum soil temperature (sweet corn 10 °C, beans 16 °C); last sowing at the first frost less the days to maturity.
- **Fixed intervals drift.** Peas sown two weeks apart in spring ripen about a week apart; a few days' difference in midsummer can move a harvest by 2–3 weeks. Widen the gap early in spring and narrow it later. Growing-degree days would do this properly; the app's cooling and day-length work (ADR 0010) is the start of it.
- **Autumn slows crops:** a 50–60 day cabbage takes about 70 as the days shorten. Multiply days to maturity by about 1.2–1.4 for crops ripening into autumn.
- **Under 10 hours of daylight, growth nearly stops** (Eliot Coleman's "Persephone period"). Crops for winter picking should be fully grown by then and overwintering crops about three-quarters grown. Hobart and Melbourne have such a period; Brisbane and Darwin never do. Work it out from latitude (`dayLength.ts`).
- **Stagger by variety instead of by date:** one sowing of an early, a mid and a late variety spreads the harvest with one job, not three.
- **At most as many sowings as the window allows.** The app's cap of 4 batches is too low for lettuce and too high for a short-window crop.

### A6. Two or three crops from the same ground

- **"One out, one in"** (Huw Richards): the moment a crop comes out, the next goes in. His 8–12 kg/m² needs it.
- **Seedlings raised in trays** spend 2–4 weeks off the bed (leeks up to 3 months), so the next crop is sown before the last is cleared. **Days in the bed = days to maturity − days in the tray.**
- **Proven sequences** (Charles Dowding): carrots → kale or rocket; onions → autumn salads; potatoes → leeks; beetroot → dwarf beans; peas → leeks; spinach → carrots. Extension services give cool → warm → cool sets: peas or broad beans → zucchini → kale; lettuce → beans → broccoli; overwintered garlic → cucumber; radish → bush beans → late lettuce.
- **Catch crops** fill the space while a slow crop is small: radish with carrots or under young brassicas; lettuce under sweet corn, at the foot of a bean or pea trellis, or between young Brussels sprouts. Space them at the average of the two crops' spacings.
- **Summer shade is useful:** lettuce and coriander last longer in the shade of a tall crop in hot weather.
- **Late summer is a second spring:** most winter and hungry-gap crops are sown then, while the summer crops are still producing. A plan that forgets this leaves winter empty.
- **Secondary harvests** count: onion tops, pea shoots, broad bean tips, beetroot leaves, broccoli side shoots, pumpkin and zucchini shoots.
- **Dwarf (bush) beans** fill small gaps anywhere.

### A7. Gluts

- **Caps on the notorious crops.** One US table suggests per person: zucchini 1–2 plants, cherry tomato 1–4, bush beans 4–8, silverbeet 2–3, cucumber up to 6. Epic Gardening suggests 4 zucchini plants a family, which its own hosts joke is too many. With a zucchini giving 3–13 kg over a few weeks, **1 plant for one or two people and 2 for a family is enough**, and a second sowing a month later beats more plants.
- **Determinate (bush) tomatoes ripen together:** right for a passata weekend, wrong for salads. **Indeterminate (staking) tomatoes** crop until frost or disease: right for eating fresh.
- **Unpicked plants stop.** Beans, cucumbers and zucchini need picking every 1–3 days at their peak. A plan with more of them than the family will pick loses yield as well as food.
- **Tomatoes always give more than planned**, and that is fine only when there is somewhere for them to go (a freezer, bottles).
- **Cabbage at close spacing** gave more kg per m² but smaller heads in Epic Gardening's own trial: better for a household, which wants one small cabbage at a time.
- **A glut has no value past what can be eaten, kept or shared.** This is the same rule as A3.1, and it is the one the app currently breaks.

### A8. Using space well

- **Beds 0.9–1.2 m wide and no longer than about 3 m**, never walked on, plants set evenly so the leaves just meet. One standard bed size makes covers and nets swappable.
- **Grow up, not out.** A trellised cucumber, bean, pea or small pumpkin gives about the same per plant in a fraction of the footprint. Count the gain as **ground saved**, not extra yield per plant (trials on yield are mixed). Climbers go on the **southern** side of a bed, where they never shade the crops to their north.
- **Paths and edges:** pumpkins and nasturtiums can run over paths, lawn or the compost bay in summer. A sprawling crop needs a place to start, not a bed to fill.
- **The claimed 2–6 times gain from square-foot and biointensive spacing has no replicated trial behind it.** Close spacing gives more per m² at the cost of more water, feeding and disease.
- **Pots** (minimum volumes, University of Maryland): radish 0.5 L; leaf lettuce and beetroot 2 L; bush beans, carrots, silverbeet and cherry tomato 7.5 L; full-size tomato, capsicum, eggplant, cucumber and cabbage 19 L; zucchini 38 L. Huw Richards grows potatoes in 35 L tubs.
- **Leave 5–10% for flowers** (alyssum, calendula, borage, nasturtium, coriander left to flower) to bring in the insects that eat pests.

### A9. Sun and shade

- **Fruiting crops** (tomato, capsicum, eggplant, cucumber, zucchini, pumpkin, corn, beans): at least 6 hours of direct sun; don't suggest them under that.
- **Roots and heading brassicas:** worth trying from about 4 hours.
- **Leafy greens and many herbs:** 3–4 hours; thinner leaves, slower to bolt.
- **Australian shade list** (Sustainable Gardening Australia): rocket, coriander, spinach, silverbeet, kale, pak choy, parsley, radish, kohlrabi, sweet potato, rhubarb.
- **Nothing edible crops in full shade.** No source gives a numeric yield penalty for part shade, so store thresholds, not multipliers.
- **Run beds north–south**; keep them about one obstacle-height clear of anything on their northern side; a bed shaded in winter is a summer-only bed.

### A10. Rotation, companions and soil

- **Rotation is a soft rule at home.** Extension advice is 3–4 years between crops of one family in one spot, but its benefit in home gardens is small, and Dowding and Huw Richards don't follow it at all with yearly compost. Score against repeating a family in the same spot; make it a hard rule only where the gardener records a soil disease (clubroot, onion white rot).
- **Compost:** about 2.5 cm on every bed once a year (Huw Richards); no extra feed before a second planting (Dowding).
- **Over-feeding is a beginner mistake** (Self Sufficient Me): feed when refreshing a bed, when leaves pale, or at fruiting.
- **Companions with evidence:** sweet alyssum in the beds (hoverflies and lacewings that eat aphids); lettuce in summer shade; legumes in the rotation; marigolds against root-knot nematodes only as a dense planting over the whole bed for two months before the crop, not dotted about.
- **Weak or folklore:** onions with carrots, basil with tomatoes, and most "likes and dislikes" charts. Don't encode them as benefits.
- **Keep apart:** sunflower and Jerusalem artichoke suppress neighbours; nothing from the tomato family near a walnut.
- **Every companion competes for light and water**, so each has a yield cost.
- **An idle bed gets a green manure**, never bare soil.

### A11. Beyond the vegetable beds

- **Fruit trees:** dwarf apples bear in 2–3 years, semi-dwarf apples and pears in 4–5, full-size apples in 7–10; peaches, plums and cherries in 3–4. For small gardens: dwarf rootstocks, columnar apples, multi-grafts, and espalier against a north- or west-facing wall. Orchard areas give the least per m² but need the least work (about 4 minutes per m² per 30 days). A lemon tree is the classic high-value choice, but we have no sourced Australian yield per tree.
- **Perennial vegetables** give food for little work once settled: asparagus (15–20 years from one bed), rhubarb, globe artichoke, warrigal greens, perennial basil, chives; in the north, Malabar spinach and sweet potato (leaves as well as tubers).
- **Year two is better than year one.** Overwintered crops, perennials and better soil all arrive in the second year. The forecast should say so.

### A12. The year in different climates

- **Temperate hungry gap:** late winter to mid-spring. Bridge it with sprouting broccoli, kale, leeks, silverbeet, autumn-sown broad beans, citrus on the tree, and stored pumpkin, onions and garlic.
- **Winter as a "living greengrocer":** where the ground doesn't freeze (all of lowland Australia), winter crops stand in the bed and are picked as needed. This is cheaper than any storage and suits Australia better than the cellars northern sources assume.
- **Tropical and subtropical wet season:** European crops fail. Switch to snake bean, winged bean, okra, sweet potato, taro, rosella, corn, Thai basil, kangkong, Ceylon and Malabar spinach, eggplant and pumpkin; grow tomatoes, lettuce and potatoes in the dry season. Green-manure empty beds with cowpea or lablab.
- **Subtropics have two good windows** for crops like zucchini (spring and autumn), with a too-hot gap between (Self Sufficient Me). The planner must handle a crop with more than one window a year.
- **A crop that is hard in the user's climate is an advanced crop** (garlic in the subtropics). Suggest it last, with a warning, however much the family eats.

---

## Part B: the rules

Each is written to be testable. "Need" is the consumption model's figure; "kept" is the pantry model's.

**What to grow first**

- **R1.** Value is counted only up to what the family will eat fresh plus what the household can store, preserve or (if they say so) share. Past that, more plants are worth nothing.
- **R2.** Compare crops by benefit per m² per week in the bed, not per plant or per year.
- **R3.** Every herb the family cooks with gets one plant (two for parsley, basil and coriander) before anything else is sized. Herbs cap out fast: never fill spare ground with more.
- **R4.** With little space, the order is: herbs → cut-and-come-again leaves (lettuce, rocket, silverbeet, kale, spring onion) → cherry tomato and one zucchini or cucumber on a trellis → climbing beans or snow peas → chilli and capsicum → garlic.
- **R5.** Staples (potato, onion, carrot, pumpkin, sweet corn) come in only when the higher-value jobs are covered, unless the family's goal is "most food" or they pin them. In pots or under about 2 m² a person, say "cheaper to buy" and offer the space to something else.
- **R6.** Only suggest what the family ticked or its close relatives; a crop nobody eats has no value at any yield.
- **R7.** A crop that can't be started in the next window, lacks the sun it needs, or is hard in this climate is not suggested, whatever its value.
- **R8.** Variety before depth: give each ticked food its first useful amount before any food gets its full amount.

**How many**

- **R9.** Pick-daily crops: plants per sowing = weekly need × sowing interval ÷ yield per plant; repeat for as long as the window allows.
- **R10.** Standing crops: plants = weekly need × weeks it holds ÷ yield per plant, one or two sowings.
- **R11.** Staples: plants = weekly need × the weeks it keeps in this household ÷ yield per plant. Never more than can be stored.
- **R12.** Glut crops: fresh need over the picking window, plus only what the freezer and jars can take.
- **R13.** Hard caps unless pinned: zucchini 1 plant for one or two people, 2 for three or more; cherry tomato 1 per two people; cucumber 1 per person. *(Built 19 Dec 2026: `choose.ts` GLUT_CAP.)*
- **R14.** Sweet corn is planted in blocks of at least 8–9 for pollination, or not at all. *(Built 19 Dec 2026: `choose.ts` BLOCK_MIN, 8.)*
- **R15.** Children count by their share of an adult's serves (the consumption model), not as half an adult.
- **R16.** A beginner's forecast uses the low yield; harvest logs move it.

**When**

- **R17.** Sowing interval = the length of one sowing's picking, unless the plant record gives one.
- **R18.** The number of sowings is whatever fits between the first and last start dates; no fixed cap.
- **R19.** Days to maturity stretch by 1.2–1.4 for crops ripening as days shorten; crops for winter picking must be full-grown before day length falls under 10 hours.
- **R20.** Every plan for a temperate postcode sows hungry-gap crops in late summer and autumn; every plan for a tropical postcode has wet-season crops.
- **R21.** A crop with two windows a year (subtropics) can be planted in both.
- **R22.** Bush tomatoes for preserving, staking tomatoes for fresh eating; one early and one late variety before two sowings.

**Where**

- **R23.** No bed sits empty for more than 6 weeks in the growing season: a follow-on crop, a catch crop or a green manure fills it.
- **R24.** A follow-on raised in a tray may start before the bed is clear; its bed time starts at transplanting.
- **R25.** Prefer a different family for the follow-on; penalise the same family in the same spot within 3 years; forbid it only for a recorded soil disease.
- **R26.** Tall crops and trellises on the southern side; shade-tolerant leaves may go in their summer shadow.
- **R27.** Climbers get a trellis and are charged for the ground under it only.
- **R28.** Sprawlers (pumpkin, sweet potato, watermelon) are placed at bed edges and charged for the bed they start in when there is path, lawn or fence for them to run over.
- **R29.** Fruiting crops need 6 hours of sun, roots 4, leaves 3; under the threshold the crop is not placed there.
- **R30.** Pots: only crops whose minimum pot volume fits; one plant per pot except leaves and herbs.
- **R31.** Catch crops (radish, lettuce, spring onion) may share a slow crop's space for its first 4–6 weeks.
- **R32.** Keep 5–10% of bed space for flowers in gardens over about 10 m². *(Built 19 Dec 2026: `choose.ts` FLOWERS_FROM_M2 10, FLOWER_SHARE 7.5%, two kinds.)*

**The whole plan**

- **R33.** Weekly work stays under what the household said it has (about 30–60 minutes a week per 10 m²).
- **R34.** Anything the user pins (a crop, a count, a bed) is kept, and the plan is built around it; the app says what the pin costs.
- **R35.** The plan reports cover of need, money saved, weeks with something to pick, kg with nowhere to go, and hours a week, each as a range. *(Partly built 19 Dec 2026: cover and money as poor-to-good-year ranges in the growing summary; weeks, spare kg and hours still single figures.)*
- **R36.** Every suggestion carries its reason in a sentence.
- **R37.** No plan promises to replace the grocery bill or meet calorie needs.
- **R38.** Year two is forecast higher than year one where perennials and overwintered crops are in the plan.
- **R39.** Trees and perennials are suggested for ground that isn't bed: fences, walls, lawn edges.
- **R40.** Each season's "too much / about right / not enough" answers and harvest logs change next year's counts.

---

## Part C: what the three videos add

**Epic Gardening, "Exactly How Much To Plant for a Family of 4"** (US; converted to metric)

- 9–19 m² of bed a person, or 3–4 beds of 1.2 × 2.4 m a person, for seasonal eating, not the whole grocery bill.
- Per family of four, per season: potatoes 20–30 plants at 45–60 cm (1.4–2.7 kg a plant), two crops a year where the season allows; tomatoes 8–12 (2 cherry, 4 slicing, 4 sauce); brassicas 16–20 heads, of which 4–8 cabbages; zucchini 4 and pumpkin 4; one kale, silverbeet or collard plant a person for each kind the family likes; peas 40–60 and beans 30–40 split into two sowings each; sweet corn 16–24 in blocks, or 8 a month; capsicum and chilli 8–12; carrots 120–160, 20–30 every 3 weeks; cucumbers 6–8 on a trellis.
- Lettuce by the week: 7 heads a week means 7 plants a week.
- Useful as a **sanity check on our counts** and as the plain-language shape for explanations. Not usable as data: US varieties and seasons, no consumption basis, and its zucchini and cucumber counts would cause the gluts we are trying to stop.

**Huw Richards, "How This 1/32 Acre Garden Feeds 2 People All Year"** (Wales, cool and wet)

- 125 m² in all gave just over 700 kg in a year in his telling (earlier reports say 586 kg, and the first-year target was 365 kg): one person on a mostly plant diet, or two on a mixed diet.
- **About 80% of the space to about 12 staple crops the household really eats, the rest to extras.** Plan by month, not by year: the plan becomes a monthly to-do list.
- One out, one in; 8–12 kg/m² needs succession; know each crop's yield per m² and the household's portion sizes.
- Winter crops sown in spring and summer stand as a "living greengrocer"; late summer is a second spring.
- Define the goal first (theirs was a kilo a day). Grow what you eat. Simplify varieties. Review and refine each winter.
- Vertical growing, hoop covers, standard bed sizes, 5–10% flowers, squash on the compost bay, secondary harvests.
- He doesn't rotate crops.
- For Australia: his polytunnel and hotbed are answers to a cold, short summer. The southern Australian equivalents are shade cloth in summer and a cover in winter; the ideas of standard beds and movable covers carry over.

**Self Sufficient Me, "5 Tips for Beginner Food Gardeners"** (south-east Queensland, subtropical)

- Grow what you like to eat, not just what is easy or grown commercially nearby (cheap local produce is the worst thing to grow yourself).
- Timing is local: in the subtropics zucchini has two windows, autumn and spring, and suffers in midsummer. Start from a local chart, then learn the garden's own microclimate.
- A crop that is hard in your climate is an advanced crop. Start with what you like that is also easy.
- Know your soil; don't over-feed; net rather than spray; expect a few failures every year.

---

## Part D: what we don't know (logged in `docs/DATA-GAPS.md`)

1. **No measured Australian yield per crop.** The Edible Gardens per-crop table exists but its dataset is non-commercial; ask the authors.
2. **Herb yields** per plant (basil, parsley, coriander, chives, mint) have no home-garden source at all.
3. **Herb bunch weights** at Australian supermarkets: needs someone to weigh a few bunches.
4. **Retail prices** come from third-party trackers of Sydney stores in December. They need a source we may use and a seasonal average, since a tomato is dearest when the garden has none.
5. **Hungry-gap and wet-season crop lists** need Australian sources read by a person (the NT Government manual blocked automated reading).
6. **Fruit yield per tree** for citrus and dwarf trees in Australia.
7. **Shade penalties** have thresholds but no numbers.
8. **Succession intervals** are from a US seed company.
9. **Nutrition per m²** has no ready-made table; see Part E for what data exists and how we might use it.
10. **Diet-style and starch multipliers** in the consumption model are still assumptions.

---

## Part E: nutrition (looked into 19 Dec 2026, after Alana's question)

**Short answer:** the data exists and a commercial app may use it. What doesn't exist is a ready-made "nutrition per m²" table, and the published scores don't suit a planner as they stand.

**What exists**

| Source | What it is | May we use it? |
|---|---|---|
| FSANZ Australian Food Composition Database, Release 3 (Dec 2025) | 1,588 foods, 58 or more nutrients each, including a 2020 Hort Innovation fruit and vegetable analysis program | Yes: Creative Commons Attribution, commercial use allowed, credit FSANZ. The version (3.0 Australia or 4.0) needs confirming before it goes in `data/sources.json`. Fresh-herb cover unchecked. |
| USDA FoodData Central (SR Legacy) | Broad raw-food composition, including fresh herbs | Yes: US public domain. US varieties and methods. |
| Di Noia 2014, "Powerhouse fruits and vegetables" (CDC journal) | 41 fruits and vegetables scored on 17 nutrients per 100 kcal | Yes: public domain. Covers no beans, peas, potato, corn, zucchini, cucumber or eggplant. |
| NRF9.3 (Drewnowski) | A published formula: 9 nutrients to encourage less 3 to limit | A formula, free to apply to our own data (unread in full). |
| Australian Dietary Guidelines 2013 | Five vegetable sub-groups (green and brassica, orange, legumes, starchy, other) and a 75 g serve | Facts in our own words only; the text is NHMRC copyright, not CC BY. Being revised (2027). |
| ANDI (Fuhrman) | Proprietary score, weights unpublished | No. |

**What the scores say** (Di Noia, per 100 kcal; spot-check against the paper's Table 2 before any use): watercress 100, Chinese cabbage 92, silverbeet 89, beetroot leaves 87, spinach 86, leaf lettuce 71, parsley 66, cos lettuce 63, chives 55, kale 49, red capsicum 41, rocket 38, broccoli 35, pumpkin 34, spring onion 27, cauliflower 25, cabbage 25, carrot 23, tomato 20, lemon 19, strawberry 18, radish 17, leek 11, sweet potato 11. Garlic, onion and blueberry didn't reach the threshold of 10.

**Why not to use a score like this directly**

- Scored per 100 kcal, watery leaves and herbs win everything and the foods that fill a plate (sweet potato, pumpkin, beans) come last. A planner following it would grow watercress.
- Herbs are eaten by the gram. A high score times 3 g is nothing.
- Raw figures; cooking loses vitamin C and folate. Iron and calcium in spinach and silverbeet are poorly absorbed.
- Variety, soil and season move the numbers a lot. Bands (high, medium, low) are honest; decimals aren't.
- One study of nutrients per dollar found beans, peas and potatoes the best value and "other vegetables" the worst: the opposite order. (Part-funded by the US Potato Board.)

**Suggested, in this order**

1. **Cover the groups** (no nutrient data needed). Tag every food plant with a group: green and brassica, orange, legumes, starchy, other vegetables, fruit, herbs. The plan should give the household something from each vegetable group in as many weeks as it can. This fits the "something fresh every week" part of the score, is easy to explain ("your plan has nothing orange from June to September"), and matches how the guidelines talk.
2. **Later, a band per plant** (high, medium, low), worked out by us from the FSANZ database per 100 g as eaten on about ten nutrients, shown on the plant page and used only to break ties between otherwise equal crops.
3. **Not a fourth goal for now.** Nutrition as a headline number would need eaten-weight data and cooking losses we don't have, and would read as dietary advice, which the consumption model rules out.

---

## Part F: making food last on a budget (More Than Farmers, read 19 Dec 2026)

_Alana's suggestion. Five videos from the More Than Farmers channel, transcripts read in full (auto-captions, so some numbers may be mis-heard): "How to Preserve a Year's Worth of Food Without Going Insane", "How Much Space to Grow and Store 75% of Your Food", "How We Stock Our Pantry for Winter", "Easy Crops to Grow to Stock Your Pantry" and "This Common Root Cellar Mistake Can Be Deadly". A family of six in Ohio (winters below freezing), about 500 m² of beds. Their claims, restated; none checked against a food-safety or Australian source._

**Their order of effort, least work first.** This is the most useful thing in the videos, and it matches the four jobs in the storage research:

1. **Cure and put on a shelf:** potatoes, sweet potatoes, onions, garlic, pumpkin. No kitchen work at all.
2. **Straight into a fridge:** carrots, unwashed, in bags.
3. **Dry on the plant, shell, and bucket:** dry beans, dent corn, popcorn, herbs. Cooked in winter.
4. **Freeze:** berries, sweet corn, broccoli, green beans, pumpkin puree. Tomatoes are frozen whole at the peak and bottled later, in a few big sessions in a quiet week.
5. **Bottle last**, and mostly tomatoes.

**How they avoid burning out:** preserve only what the family eats; keep bottling and freezing to a minimum; push kitchen work into winter; only bottle or freeze stored produce when it is about to spoil; give the rest away; add one new crop a year.

**What costs little or nothing**

- Free food-grade buckets from restaurants and shops; donated crates; an old spare fridge for carrots; shelves from plain framing timber.
- No vacuum sealer (plain freezer bags) and no freeze dryer: both judged not worth the money when everything is eaten within a year.
- They don't bottle anything that stores dry or cured (beans, potatoes), and don't preserve eggs.
- Somewhere cool that isn't a cellar: a garage, under the stairs.
- A damp cloth over potatoes in a dry space, to keep them from shrivelling (heard of, not tried by them).

**Curing and keeping, as they do it**

| Crop | Before storing | Where | They get |
|---|---|---|---|
| Onion (storage varieties) | Tops bent over a week; dried under cover out of sun and rain 2 weeks with tops on; tops cut to a short stub; 2 weeks more; skins left on | Cool and dry, apart from potatoes | About 9 months |
| Potato | Cured in the dark until skins toughen | Cold, dark, in crates | About 9 months, rubbing off sprouts about three times a winter because their room is warmer than ideal |
| Sweet potato | Cured 3 to 4 weeks | 10 to 16 °C, fairly dry | Firm through winter with no checking; big ones keep best |
| Butternut pumpkin | Cured on the porch | An unheated room is enough | Through winter; immature ones wrinkle |
| Carrot | Not cured, not washed | Fridge, in bags | All winter |
| Dry beans | Pods dried on the plant, then under cover 1 to 2 weeks; shelled; dried again; a fingernail must not dent the bean | Airtight jars or buckets | Years |
| Herbs | Dried | A dark cupboard (light fades them) | A year |

**What goes wrong:** onions scalded by sun rot from the neck; red-skinned potatoes sprout first; one rotting item spoils its neighbours, so they sort the stores two or three times a winter and eat the small, blemished and early-sprouting lots first. Beans, corn and herbs sealed before they are fully dry go mouldy.

**Safety points they raise** (theirs; to check before the app says any of it)

- **An enclosed store needs air:** a low inlet and a high outlet. They say stored produce gives off carbon dioxide, which can build up dangerously in a sealed cellar.
- Onions and potatoes in separate spaces (they say onions make potatoes sprout sooner).
- Potatoes in the dark.

**Space, for scale:** their unpowered cold room is about 8 m², half used, and holds roughly 270 kg; one 425 L freezer takes a year of fruit and vegetables for six. They note that two beds of dry beans give only a few litres of beans, where the same beds in carrots or potatoes give far more food.

**What carries over to Australia, and what doesn't**

- **Doesn't:** the cold room itself. It sits at 4 to 10 °C without power because the ground freezes outside; almost no Australian house can do that. Nine months of potatoes and onions depends on it. (The storage research already puts home-stored potatoes here at 6 to 10 weeks without a spare fridge.)
- **Does, at 10 to 20 °C:** sweet potatoes, pumpkins, dry beans, dried corn and herbs, and anything frozen or bottled. So for a house with no cool store, the keepers to plan around are **pumpkin, sweet potato and dry beans**, with **a spare fridge** as the cheapest "cellar" for carrots, onions and garlic, and the **freezer** as the holding place for tomatoes.
- **Does, everywhere:** the order of effort; freezing tomatoes whole to bottle later; eating the poor keepers first; checking stores; not preserving what stores as it is.

**Rules these add** (numbered on from Part B)

- **R41.** Suggest ways of keeping a food in order of work: cure and shelve, then fridge, then dry, then freeze, then bottle. Never suggest bottling a food that keeps dry or cured.
- **R42.** With no cool spot and no spare fridge, the storage crops to plan are pumpkin, sweet potato and dry beans; say that potatoes and onions will keep only weeks. *(Built 19 Dec 2026: the summary's no-cool-spot note; the chooser already sizes by what keeps.)*
- **R43.** A tomato glut in a busy week: freeze whole now, bottle later. Count it against freezer space until then.
- **R44.** Stored crops get jobs on Home: cure (onions four weeks, sweet potatoes three to four), check the store every few weeks, eat small and damaged ones first, rub sprouts off potatoes kept above about 5 °C. *(Built 19 Dec 2026 in `care.ts`: cure and look-over jobs for crops with a cool, dry store, every three weeks; R45's "keep them apart" is in the onion and potato jobs.)*
- **R45.** Onions and potatoes are never put in the same store.
- **R46.** A poor-keeping variety (red-skinned potatoes) is planted in smaller numbers and marked "eat first".
- **R47.** For food per bed, potatoes and carrots rank above dry beans; dry beans are for the household that wants a protein that keeps for years.

---

## Sources

Read in full unless marked (unread).

- Nutrition: Di Noia 2014, *Preventing Chronic Disease*: https://www.cdc.gov/pcd/issues/2014/13_0390.htm ; FSANZ, About the Australian Food Composition Database, Release 3, and https://www.foodstandards.gov.au/copyright ; USDA FoodData Central on data.gov; Drewnowski and Rehm 2013, *PLoS ONE*: https://pmc.ncbi.nlm.nih.gov/articles/PMC3654977 ; Drewnowski 2010 on NRF9.3 (unread); FSANZ classification of foods against the Australian Dietary Guidelines; eatforhealth.gov.au serve sizes (unread).

- Csortan, Ward and Roetman 2020, "Productivity, resource efficiency and financial savings: an investigation of the current capabilities and potential of South Australian home food gardens", *PLOS ONE*: https://pmc.ncbi.nlm.nih.gov/articles/PMC7156066
- McDougall, Kristiansen and Rader 2019, "Small-scale urban agriculture results in high yields but requires judicious management of inputs to achieve sustainability", *PNAS*: https://pmc.ncbi.nlm.nih.gov/articles/PMC6320530
- The Conversation 2022, on the University of Adelaide lawn-to-vegetables study: https://theconversation.com/fennel-looking-a-bit-feeble-growing-enough-veggies-to-feed-yourself-depends-on-these-3-things-182475
- Edmondson et al. 2020, *Scientific Reports*, supplementary Table S1 (UK own-grown yields).
- Dobson, Warren and Edmondson 2021, University of Sheffield allotment diaries summary: https://sheffield.ac.uk/sustainable-food/news/diary-project-reveals-true-cost-growing-food-allotment
- Doiron 2009, "What's a garden worth?": https://finegardening.com/article/whats-a-garden-worth
- Virginia Tech 426-331, home garden planting guide (row yields, plants per person); 426-335 (intensive gardening).
- Kansas State MF315 (days to harvest); Clemson HGIC "How much to grow" (harvest windows).
- Garden Clinic (Australia), kitchen garden yields per plant: https://www.gardenclinic.com.au/how-to-grow-article/kitchen-garden-spring-planting
- Cheap Vegetable Gardener value ranking: https://www.cheapvegetablegardener.com/?p=1250 ; Bartholomew, *High-Value Veggies* (press summary); National Garden Bureau efficiency score (via Bonnie Plants).
- Prices: weeklyshop.au price pages (Woolworths and Coles, December 2026); ShopBack produce comparison (July 2026); Harris Farm (coriander).
- Harvest to Table, Garden Betty, The Old Farmer's Almanac planner (plants per person tables).
- Ecology Action (Jeavons) FAQ: https://www.growbiointensive.org/FAQ/FAQ_RawFood.html ; Clive Blazey in The Age, 2007.
- Johnny's Selected Seeds succession interval chart; NCAT/ATTRA "Scheduling vegetable plantings for continuous harvest"; University of Connecticut "Succession planting"; NC State Extension on the Persephone period.
- Charles Dowding newsletter, "Keep pace with summer growth" (second plantings); University of Maryland Extension (succession sequences, container sizes, rotation).
- Sustainable Gardening Australia: "Edible plants for shade", "Top productive perennials"; Linda Woodrow, Witches Kitchen (trellises on the southern side); Urban Food Garden (bed orientation).
- Iowa State and UC Master Gardeners (sun thresholds).
- Wisconsin Extension and RHS (rotation); University of Delaware "A new approach to companion planting"; Mississippi State (companion myths); UF/IFAS NG045 on marigolds (unread).
- University of Maine Extension (years to bearing); Green Harvest (fruit trees for small gardens); University of Queensland QAAFI (backyard hens).
- Diggers Club and Deep Green Permaculture (tropical wet-season planting).
- More Than Farmers (YouTube), five videos on storing and preserving, transcripts read 19 Dec 2026: ids hU9C4rbK6wg, ac9_vae9DxY, mrMv21rcVbM, X_5Htzcri-E, _o5Sxbhd48E.
- Videos: Epic Gardening, "Exactly How Much To Plant for a Family of 4" (2026); Huw Richards, "How This 1/32 Acre Garden Feeds 2 People All Year"; Self Sufficient Me, "5 Tips for Beginner Food Gardeners". Transcripts read 19 Dec 2026.
