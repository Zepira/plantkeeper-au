# Data gaps

One line each: the plant (or area), the field, and what's missing or doubtful. Add to it whenever you notice something (`CLAUDE.md`). Remove a line only when it's fixed, and say how in the commit.

## General

- All plants, all fields: every record is a draft (`verified: false`). A person must check each one against its sources.
- All plants, sources: NSW DPI, Agriculture Victoria, NT and Qld DPI pages refused automated reads (403 or bot checks) while drafting, so most records rest on ABC Gardening Australia and Sustainable Gardening Australia. A person reading the state pages could raise many groups to high confidence.
- All plants, climate: sowMin and growMax for the new (non-prototype) plants are Claude's estimates from sowing guides, not published thresholds (low confidence). The reference calendar test (docs/REFERENCE-CALENDAR.md) checks them.
- All plants, safety: ASPCA covers dogs, cats and horses only; chickens are unknown everywhere. Decide a rule for "toxic" vs "mild" where ASPCA says only "toxic" but the signs are mild stomach upset (oregano, lavender, parsley, mint, citrus, fig).
- All plants, yield: many are null or converted from US tables (Cornell, Penn State, LSU, UVM); no Australian per-crop yield table. The MSU chart PDF was blocked.
- All plants, value: retail prices are Claude's rough estimates, never checked against a shop.
- Consumption baselines for 16 new foods (18 Dec 2026): shares of the ABS groups are PlantKeeper assumptions in round numbers (spinach and celery 15% of leaf and stalk, rocket 5%, bok choy 5% of brassicas, peas 30% of peas and beans, leek 3% of other vegetables, avocado 30% of other fruiting vegetables, orange 45% and mandarin 30% of citrus, banana 50% and mango 15% of tropical fruit, blueberry 35% and raspberry 10% of berries). Watermelon (8 g a day), peach (3 g) and dill are flat guesses: ABS has no melon or stone-fruit figure on the release page read. Salad foods now add up to 51.9 of the category's 52.5 g a day, so there's little room left for more salad foods.
- Climate, under cover: an unheated greenhouse or polytunnel is modelled as 5 °C warmer and frost-free (UNDER_COVER_C, an assumption) for "it would grow in a greenhouse". Winter-frost warnings use site.frost 'tender' and the postcode's frosty weeks (0.25 or more frosty nights a week); 12 or more frosty weeks makes it an error.
- Fruit records (18 Dec 2026): mandarin, orange, avocado, mango, banana, peach, blueberry, raspberry are drafts from ABC Gardening Australia (Fruit Guide table and episodes) and UVM berry yields. Chill hours (peach 150-1000, blueberry 150-800, raspberry 400-1500), sowMin/growMax, daysToFirstPick, pickWeeks, spacing, pot sizes and keeping days are Claude's estimates. No yields for the trees or banana. The planting window doesn't gate on chill or winter frost, so peach shows as plantable in Darwin and mango in Melbourne's warm months; the plant checks warn about chill, but nothing warns that a frost-tender tree won't survive the winter. Orange's size comes from the guide's combined grapefruit/orange/tangelo row. No consumption baselines for these foods yet.
- New records (18 Dec 2026): peas, spinach, rocket, bok-choy, leek, celery, dill, watermelon, cherry-tomato are drafts with thin sources. ABC plant profiles give only a few fields, and SGA has no page for most of them. sowMin, growMax, keeping days, root depth, pot sizes and several timings are Claude's general-knowledge estimates (noted in each record). Missing: yields for rocket, bok choy, dill, celery (Cornell counts celery in plants) and cherry tomato. Pets are not checked against ASPCA. Consumption baselines don't include these foods yet, so ticking them doesn't change the family estimate (cherry tomato counts as tomato through variantOf). In Darwin the cool-season greens show as not suited, though many gardeners grow them in the dry season; check growMax for bok choy, rocket and dill.
- All food plants, pantry fields (18 Dec 2026): keeping times rest on Clemson HGIC (South Carolina) factsheets. They are US home-storage figures, so check them against an Australian postharvest source (state DPI, the Postharvest Handbook). Missing from the sources read: dry-onion storage length (8–20 weeks assumed), ideal store temperatures for pumpkin and garlic (12 °C assumed), keeping times for beetroot, leek, kale, silverbeet, cauliflower, eggplant, peas, melon and citrus, and whether strawberries, tomatoes and herbs other than basil freeze (NCHFP fruit and tomato pages not read). University of Minnesota's storage table, the likely best source, refuses automated reads: read it by hand. The rule that warmth shortens storage life by about 25% per 5.5 °C wasn't found on a primary page, so it's used as a PlantKeeper assumption. kitchen.job, kitchen.cookedShare, holdsWeeks (except carrot and beetroot) and 0.75 kg fresh per litre of freezer are assumptions.
- Pantry model, space and use (assumed): a shelf holds about 40 kg, plenty about 250 kg; the crisper about 5 kg, a spare fridge 50 kg; freezers 20, 60 and 150 L; a cool spot runs 2 °C above the outside mean (12–28 °C); a household that puts a crop by uses about half a year of its cooked share (PRESERVED_WEEKS). A week counts as covered at 90% of need, and as the hungry gap under 50%.
- Consumption, diet style (step 3a): ×1.1, ×1.25 and ×1.35 vegetables for meat sometimes, vegetarian and vegan are assumed. Check against ABS and dietary survey figures. The legumes group for vegetarian and vegan households isn't built: it needs sourced per-person baselines for dried beans, peas, broad beans and sweet corn.
- Consumption, starches (step 3b) and "does this look right?" (step 8a): ×1.5, ×1 and ×0.25 by rank, ×0.75 and ×1.3 for less and more, and a shopping bag of about 4.5 kg are all assumed.
- All plants, pots: a pot needs to be as deep as rootDepthCm, capped at 45 cm (POT_DEPTH_MAX, PlantKeeper's assumption: in-ground root depth overstates what a watered pot needs). Crops need a pot as wide as the smaller of their row spacing and spread. Several records' pot.minDiameterCm is narrower than the plant (cabbage 25 cm against a 40 cm spread), so check the pot minimums against a source.
- All plants, neighbours.companions: auto-arrange doesn't plant companion pairs in alternate rows yet. That needs a sourced reason for each pair (most companion claims are folklore), so it stays blocks of one crop. See docs/research/garden-layout.md.
- All plants, yield (balance rule): crops under 1.5 kg a m² a year are kept to about 1 m² (`groundCapM2`). The 1.5 kg and 1 m² are PlantKeeper's own round numbers, not sourced. The rule leans on the yield figures, so a doubtful low figure caps a crop it shouldn't. Garlic (0.6 kg a m²) and asparagus (0.22 kg a m², no ramp-up counted) look low; check them against a second source.
- Schema, start: no start method for cloves or bulbs (garlic uses "division"); add "clove" or "bulb".
- Schema, climate: no way to say garlic needs a cold spell before bulbing (vernalisation).
- **garlic, climate:** fixed 14 Dec 2026 with `sowWhile: "cooling"` (ADR 0010 update): starts from the postcode's autumn to 8 weeks after the shortest day. The 8-week tail is an assumption shared with onion; check it against a southern source with a late-winter cut-off. Perth's earlier start (late summer, per a WA DPIRD page that now returns 404) isn't allowed.
- Schema, harvest: what daysToFirstPick counts from for trees and vines in their first cropping year isn't defined.

## Look and ornamentals (schema v3, 13 Dec 2026)

- **All 91 plants, look:** every `look` is a draft. Foliage colours, growth rate, years to mature and nursery size are mostly Claude's estimates; each record's `provenance.sources.look` note says what the page read supports. A person should check them against photos and a nursery.
- **Food plants, look:** most of the pages already cited say little about appearance (beetroot, coriander, tomato, lettuce, parsley, potato, strawberry, silverbeet, radish, spring onion pages gave almost nothing), so their look is low confidence. A source with appearance data (flower colour, foliage colour and texture, growth rate) would lift this; USDA PLANTS characteristics were empty for broccoli.
- **Annual crops, look.yearsToMature:** worked out as 0.8 to 1.2 × days to first pick, in years; the planner should treat annuals by their planting windows instead.
- **Annual crops, look.flowers:** set to null for crops picked before they flower (lettuce, kale, carrot, broccoli and more); a flowering or bolting state isn't modelled.
- **Schema, look:** no flower-spike height (kangaroo paw, agapanthus, foxglove, society garlic flower well above their leaves); no per-variety flower colour (roses, camellia, cordyline and bromeliad use one placeholder colour).
- **Schema, look:** no "flowers most of the year" flag; native violet, French lavender, bird of paradise and gaura flower longer than their listed seasons.
- **Ornamentals, sources:** most rest on one source, Plant Selector+ (Adelaide, Mediterranean climate). Flowering seasons there may differ a little from Sydney's. A Sydney source (Royal Botanic Garden Sydney, a Sydney council planting guide) would be a better second source.
- **Ornamentals, climate:** sowMin, growMax and frostTender are Claude's estimates from each plant's frost tolerance (low confidence).
- **Ornamentals, care and start:** mostly general knowledge plus the pruning notes on Plant Selector+; low confidence.
- **Ornamentals, safety:** ASPCA's dogs list was read for toxic entries only (the non-toxic part didn't load fully), so many ornamentals are `unknown`. Read the cats and horses lists, and the ASPCA pages for agave and agapanthus (they didn't load). Society garlic isn't an Allium; find a toxicity source. ASPCA lists Lavandula angustifolia, not L. dentata, and Salvia coccinea, not S. leucantha or S. microphylla.
- Camellia sasanqua · space: Plant Selector+ gives 5 to 6 m for the species; most garden varieties and hedges are 2 to 4 m.
- Abelia · look.clippable: often grown as a hedge, but no care page read says it takes formal clipping; left unset. Feijoa is kept as an informal hedge (ABC); left unset until a page says it takes formal clipping. Other hedge plants (lilly pilly, photinia, viburnum) aren't in the catalogue yet.
- Bird of paradise · space: Plant Selector+ calls the entry dwarf (0.3 to 0.9 m); typical clumps are 1 to 1.5 m. Flowers much of the year in Sydney, not only spring.
- Hardenbergia · look.flowers: Plant Selector+ says pink; the species is usually purple. Both colours given.
- Cut-leaf daisy (Brachyscome multifida) · look.flowers: Plant Selector+ says pink; usually described as mauve.
- Native fuchsia (Correa reflexa) · space: the species ranges from prostrate to 3 m; pick a common garden form and size it.
- Banksia 'Birthday Candles' · look.flowers, site: flowering season, sun, soil and water aren't on the pages read; APS NSW says it flowers unreliably further north on the east coast.
- Mexican bush sage · look.flowers: colour and season not on the page read (general knowledge: purple and white, autumn to winter).
- Gardenia, dwarf agapanthus, hellebore, foxglove, bromeliad, cordyline, the three roses · space: heights and spreads are Claude's estimates; the pages read covered the genus or care only.
- Bromeliad · all: the record is the genus Neoregelia; light, frost and size vary a lot by variety.
- Roses · site: sun hours, water and soil pH are estimates; the ABC page read covers pruning, feeding and disease only.
- Murraya, dwarf nandina, agapanthus, echeveria, Agave attenuata · weed risk: check NSW and council weed lists (Plant Selector+ warns about vegetative spread for echeveria and agave; agapanthus seed spreads into bushland).
- Prostrate rosemary · look.flowers: ABC says rosemary flowers in summer, its plant finder says winter and spring; check for Sydney.
- English box, Camellia sasanqua · space: sizes are for unclipped plants; the schema has no clipped hedge height. English box may struggle in Sydney's humid summers (ABC: unreliable in subtropical warmth).
- Bird of paradise · space: height and spread came from the Plant Selector's dwarf entry (0.3–0.9 m); now from its Strelitzia reginae entry (1.5–2 m tall and wide). SANBI gives up to 1.5 m tall and 2 m across; a dwarf form could be its own record.
- Cordyline · identity: the record is the broad-leaved Ti plant (C. fruticosa, on canes), but the strappy, clumping cordylines with pink-edged sword leaves (e.g. 'Electric Pink') are common in Australian gardens and look quite different; consider a separate record.
- Canna lily (dark-leaved, red) · new record from the bronze canna's care and site data plus the RHS 'Black Knight' page (size, leaf and flower colour). Dwarf red cannas sold in pots (about 1 m) are smaller; a per-variety size is missing.
- Giant bird of paradise · look.flowers: flowering season comes from the RHS (UK), converted; pets unknown (ASPCA lists only S. reginae). It is becoming an environmental weed: check council lists.
- Canna (bronze-leaved) · identity, look: one record for peach-flowered, dark-leaved varieties; ABC gives purple leaves and coral and orange flowers. Name a variety and its exact colours.
- Mexican orange blossom · safety: not found in ASPCA's toxic list; pets unknown.
- Kangaroo paw · identity: the record is the species Anigozanthos flavidus; most nursery kangaroo paws are smaller hybrids (Bush Gems and others) that may suit beds better.
- Salvia 'Hot Lips' · space.spreadCm: 150 to 200 cm (Plant Selector+) looks wide; nursery labels usually say about 1 m. Check, since it decides whether it fits a narrow bed. (Noticed by the garden bed planner, 13 Dec 2026.)
- Japanese box · space: 100–200 cm is the unclipped size, but it's nearly always grown clipped (edging, balls, low hedges at 30–60 cm). The planner's hero model is a clipped ball at the catalogue size; a clipped-height field (see English box above) would let a bed show a low box edge. (Noticed by the garden bed planner, 13 Dec 2026.)
- Schema, look: no flower shape (spike, raceme, cluster, single, umbel); the planner's stand-ins draw every flower as a small spike, which suits lavender and salvia but not daisies or agapanthus.
- Schema, space: it isn't stated whether `heightCm` includes flower stems (lavender, lomandra); the planner assumes it does for plants with showy flowers. Say so in docs/PLANT-DATA.md either way.
- Ornamentals, climate: the 40 ornamentals were picked for Sydney, but Alana's first planner bed is in Melbourne's outer east (colder, more frost). Check frost tolerance and flowering seasons for Melbourne (a Melbourne source such as Royal Botanic Gardens Victoria) before relying on them there.
- Schema, look/origin: no field says whether a plant is Australian native (or local to a region), so the planner can't offer a "native" filter. Needs a field and a source per record (e.g. APNI/APC for native status). (Noticed by the garden bed planner, 13 Dec 2026.)
- Ornamentals, missing: bangalow palm and Colocasia (taro-type elephant ears) are still missing. The cordyline record is Cordyline fruticosa, which is frost-tender; for Melbourne, Cordyline australis may be the one people mean.
- Elephant ears · site/climate: Alocasia brisbanensis frost tolerance comes from the RHS (UK H2, about 1 to 5 °C); no Australian page read says how it does in Melbourne frosts. Many alocasias sold as elephant ears are tropical hybrids and less hardy.
- Golden cane palm · space: 4 to 8 m is the species in warm climates (RHS, UF/IFAS); in Melbourne it is slower and usually smaller. Frost tolerance for Melbourne not sourced; it is grown at the Melbourne Gardens (HortFlora).
- **Reference photos (look.photo), 14 Dec 2026:** 102 of 103 plants have a Commons photo picked by Claude from search thumbnails; a person should check each one shows the right plant. Perennial basil has none: Commons has no photo reliably named as the African blue type (Ocimum kilimandscharicum × basilicum). Weaker picks that a better photo would improve: rockmelon (a grey-skinned melon, not a netted rockmelon), strawberry (small fruit, may not be a garden strawberry), canna (dark-leaved, red) (leaves only, no flowers), gardenia, lime and eggplant (close-ups rather than the whole plant), cucumber, feijoa and sweet potato (plant hard to make out), radish, beetroot and carrot (just pulled, not growing). Bush beans is a yellow-podded bush bean.
- **Reference photos for the 12 Melbourne plants (14 Dec 2026):** picked the same way. Magnolia 'Little Gem' shows the species Magnolia grandiflora (no Little Gem photo on Commons); Japanese maple is a close-up of red-leaved 'Seigen' foliage, not the whole tree; lilly pilly is a tree with fruit that is hard to make out.

- **Garden care, first records (G3, 19 Dec 2026):** carnation, lilium, arum-lily, calla-lily and hydrangea-panicle are new drafts, and hydrangea's care was redrafted. Most rest on RHS (UK) for how-to and ABC Gardening Australia for Australian timing. Plant Selector+, SGA and HortFlora had no usable page for any of them (HortFlora returned errors for Lilium and Zantedeschia). Root depth, pot sizes, climate rules (sowMin, growMax), lifespans and most care timings are Claude's estimates.
- **hydrangea, care:** sources conflict on pruning timing for bigleaf types (ABC: winter; US extension: straight after flowering; RHS: spring). Alana decided (19 Dec 2026): prune in winter (late winter in the record), deadhead spent blooms in late summer and autumn. No source says how many cuttings a small plant can spare (the "one or two" note is Claude's). Smooth (H. arborescens, new wood, cut hard) and oakleaf (H. quercifolia, old wood, light prune) hydrangeas aren't records yet.
- **hydrangea, site:** the UMass pages on colour and pH refused automated reading; aluminium overdose warning not cited.
- **carnation, site.ph:** ABC's dianthus profile says slightly acid; RHS, NC State and ABC's plant finder say neutral to alkaline with lime each year. Set to 6.5 to 8.
- **carnation, site.heat:** ABC says dianthus suit hot dry gardens; NC State says carnations dislike high heat (probably humid heat). Set to medium.
- **carnation, care:** no citable source for how far or when to cut back after flowering (light trim after flowering is Claude's), for keeping mulch off the crown, or for layering steps. The OGTR "Biology of carnation" (Australian government) is likely the best Australian source but refused automated reading.
- **carnation, safety:** ABC says dianthus flowers are edible; ASPCA lists carnation as toxic to dogs, cats and horses (mild signs). Shown as toxic for pets.
- **lilium, identity:** one record for all garden lilies; whether L. regale is also sold as "Christmas lily" in Australia is unverified (only a NZ page, blocked). Lily beetle (Lilioceris lilii) is assumed absent from Australia; no Australian page confirmed it.
- **lilium, care:** lifting and dividing timing conflicts (RHS: autumn as the stems die; Gardening Australia, tiger lily: spring). Autumn used; the "from year 3" crowding interval is Claude's. How much stem to leave when cutting for a vase has only cross-check sources (Tesselaar, Yates).
- **lilium, site:** pH differs by group (Orientals acid, Asiatics alkaline, trumpets most soils); no salt data; frost set half-hardy because L. longiflorum takes only about -5 C while L. regale is very hardy.
- **arum-lily, safety.weed:** WA and SA declared status rests on FloraBase, a 2006 WA government statement and Green Adelaide; the DPIRD and PIRSA pages themselves would not load, and WA's current control category (C1 to C3) is unconfirmed (check WAOL). Victoria's status under the CaLP Act is unconfirmed (the Agriculture Victoria list refused automated reading). NT and ACT lists would not load. Gardening Australia calls it a Weed of National Significance; Weeds Australia says it isn't.
- **arum-lily, life:** it grows in autumn and winter and rests in dry summers, the opposite of the engine's "while growing" (spring to autumn) for ornamentals, so it has no water job. Needs a per-record growing season.
- **calla-lily, site.frost:** RHS says coloured callas die below about 5 C (tender); Gardening Australia says Z. elliottiana takes moderate frost. Tender used. Horses: no ASPCA status read.
- **Schema, care (v4):** a job has one date a year, so a window ("from late spring to mid summer") shows as one date; care at a glance says "now" for four weeks after it. "While growing" for ornamentals is spring to the end of autumn everywhere (ANNUAL_DISPLAY_DAYS, 180 days for an annual ornamental with no harvest, is also an assumption). Weed status covers states, not council areas.
- **bromeliad, care:** dividing pups is timed `after: flowering`, but `look.flowers` is null (flowering varies by kind), so the job never gets a date. Needs flowering seasons from a source, or a season-based timing.

## Feed my family (M6)

- Deploys were blocked by `npm run release:check` while the baselines cited Hort Innovation. On 13 Dec 2026 they were rebuilt from ABS groups only (the Hort-based version is in git history), so release:check passes. If Hort Innovation gives written consent, record it as `permission` on `hort-innovation-handbook` and the per-food splits can be restored from history.
- Storage crops count for `harvest.keepsDays[0]` days after picking. Pumpkin's low keeping figure still leaves a surplus at harvest and a gap later. Check pumpkin, potato, sweet potato and garlic keeping times.
- Suggestions convert yields to kg per m² using in-row × between-row spacing. For trees it's the in-row spacing squared. Check this against per-m² figures where sources give both.
- Herbs: a herb's need is a few grams a week, so a single plant "covers" it with no forecast. Herbs have no yield figures, so they show as "no figure". A per-plant herb yield (bunches a week) would let the screen say "one pot is plenty".

- Tell me what I need (U4b): foods with no yield figure get a set number to start (two of an annual, one of a perennial). Fruit trees (apple, lemon, lime), coriander, mint, oregano, rosemary, sage and thyme all fall back on it. A per-plant figure for each would let it size them properly.
- Tell me what I need: rounds a year (`cropsAYear`) come from the climate's planting window and daysToFirstPick + pickWeeks. For crops picked over a long season (tomato, zucchini), a second round late in the window may be optimistic; check against a regional calendar.

- Picture view (U5): plants are drawn growing from a quarter of their spacing at planting to full size at the first pick, with flowers 21 days before it. Both are assumptions; a per-plant "days to flower" and mature spread would make the picture truer.

- Mixed pots (UX-PLAN §5c, several herbs in one pot): blocked on data. With garden spacing (`spacingCm.inRow`), two basil need a 60 cm pot and three small herbs a 70 cm one, more mix and room than separate pots. Needs a sourced container spacing per herb (basil, chives, coriander, garlic chives, oregano, parsley, thyme, lettuce, strawberry), and which herbs shouldn't share (mint spreads by runners).

## Yields and forecasts (M5)

- 25 of 51 plants now have a `yield` block (11 added 13 Dec 2026, plus the new cabbage), all low confidence. The new ones come mostly from UVM's per-acre commercial figures, which understate intensive beds, plus Cornell, LSU and Queensland DAF (garlic).
  - Still none: the fruit trees (lemon, lime, apple, fig, mulberry, feijoa, passionfruit) and most herbs and flowers.
  - Citrus: Queensland DAF's citrus summary gives 150–180 kg per tree at maturity, but that's for commercial orchards of citrus in general, so it isn't used.
  - Pages to read by hand, because they refused automated reading: the NSW DPI Eureka SL lemon primefact (per-tree kg tables), the NT passionfruit FG3 and the Queensland passionfruit growing guide (Rigden 2011).
  - Silverbeet has one figure (Cornell 1.5 lb per plant), with no range. The Cornell PDF lost some characters when its text was extracted, so check it visually.
  - Lettuce has no head weight. Kale, basil and parsley have only commercial per-acre figures.
- Snow peas: now 0.67–1.57 kg per m² (UVM pod peas, LSU 0.97 kg per metre of row). The earlier 0.2–0.7 was a commercial Australian range and stays cited as a cross-check. UVM's "pod" and "snap" labels don't say which is snow pea.
- Asparagus, 0.18–0.45 kg per m²: a single crown at 30 cm spacing forecasts 22–54 g in year 3. Plausible for one crown, but check whether the figure is per m² of bed or per m² of crowns.
- Beans: now per m² (0.45–1.95: UVM snap beans, with Cornell's 8 lb per 10 ft row at 24 in rows as the high). LSU's bean bushel weights are inconsistent between bush and pole beans.
- Forecasts for "per plant" and "per m² per crop" crops scale down when the season cuts picking short (weeks picked ÷ `harvest.pickWeeks`). Plants that are picked once ignore it. Check this suits carrots and beetroot, which are "continuous" in the records (see their pick-type gap).
- Fruit trees in their first years: `rampYears` is set only on asparagus and rhubarb. Trees need it with `per tree per year` figures.

## Learn (M4)

- All 12 lessons and 19 how-tos are drafted from general gardening knowledge, so `sources: []` and `confidence: low`. Check each against Sustainable Gardening Australia, Gardening Australia fact sheets or a state agriculture department, cite what you read in `sources`, and raise the confidence. Facts worth checking first: mulch depth ("a few centimetres"), the six-hour sun figure for fruiting crops, sowing depth "about twice the seed's width", the stake tie spacing (20–30 cm), the potting mix health warning wording, and the rotation order (leafy, fruiting, roots, legumes).
- How-to diagrams: pinching out, tying in, hand pollinating and thinning now have simple drawings (`src/ui/Diagrams.tsx`, `diagram:` in front matter). Pruning cuts, planting depth for tomatoes and netting would be the next ones worth drawing.
- Crop guides: the `problems` field was added 13 Dec 2026 (ADR 0009); see "Problems" below for what's thin.
- Tomato, "pinch out": the care rule means removing side shoots (laterals), but the general how-to was about pinching tips. The how-to now covers both; a separate "remove side shoots" care kind would be clearer.

## App and model

- Garden map, shapes: rectangles and circles only; L-shaped and curved beds later.
- Care engine, repeats (M3): "every N weeks while growing" starts on the planting day, so a new planting gets feed and check-for-pests jobs on the day it goes in (17 rules start at week 0 after an event; the "every" rules all start at day 0). Watering on day one is right; feeding a just-sown carrot isn't. Proposed: repeats other than watering start one interval in. Needs a decision, as it changes care.ts.
- Care rules, frequency (M3): watering every 2–3 days for every crop, and lettuce checked for pests every 3 days, make Today busy. Different watering intervals in one bed (2 and 3 days) give near-daily watering jobs. Watering should follow the weather and the bed, not each plant (weather is a later step).
- Spacing circles (M2): drawn as wide as `space.spacingCm.inRow`, which is smaller than the plant's spread for sprawling crops (zucchini: 60 cm in-row, about a metre across). Consider using the spread where it's larger, once spreads are checked.
- Shade (M2): uses the middle of `space.heightCm`, and the ranges are wide (tomato 60–200 cm). A staked tomato's height, or height by growth stage, would sharpen the shade check.
- Carrot and beetroot, harvest.pick: "continuous" in the records, but home gardeners usually pull a sowing over a few weeks and then the ground is free. As "once", the gap check would suggest what to sow next. Check against sources.
- Beans and snow peas, space.perSquare (9 and 6): makes them patches in the area editor, which suits bush beans; climbing beans and peas would be better as a row along a trellis.
- Shade from the house, fences and trees: now estimated on the map (`src/domain/shade.ts`), with these assumptions to check:
  - Default heights (house 4 m, fence 1.8 m, shed 2.3 m, tree 6 m) are typical guesses, not sourced. People can change them per shape.
  - Trees count as solid shade when in leaf, which overstates it, since canopies let light through.
  - Deciduous trees (an existing tree marked "Bare in winter", or a planted fruit tree whose record has `life.deciduous`) are taken as bare from about day 152 to day 250 of the year, so midwinter counts as bare but the equinox figure (shown as "spring and autumn") counts them in leaf. Leaf fall and bud burst vary by tree and climate, and bare branches still cast some shade (left out). Unsourced.
  - Planting areas shade others when their tallest plant in the ground is at least 1.5 m (mid of `space.heightCm`); the whole area counts at that height. A fruit tree's canopy is narrower than a big tree circle, and young trees are shorter than mature ones (no height by age yet).
  - Solar time is used, not clock time, so hours are right but the times of day aren't.
  - The plan's sun check now uses the map's figure for the season in the middle of each planting's time in the ground (summer about day 335–59, winter about day 152–243, otherwise the equinox figure), unless the person typed their own sun hours for the bed. A long-season crop spanning two seasons gets the middle one only.
- All plants, harvest.successionWeeks: not set on any record yet, so every crop uses the default interval (about 60% of its picking weeks, 2–6 weeks). Source a sowing interval for the quick crops (radish, lettuce, coriander, beans, spring onion).
- Succession, family needs: batches are sized by how many plantings you choose, not yet by how much the family eats each week (M6 Feed my family).
- Consumption, transfer: when the family ticks only one food in a category, it absorbs 60% of every unticked food's share (CONSUMPTION-MODEL step 4), so "loads of tomatoes, nothing else in salad" gives about 80–160 kg a year for two adults and two children. Proposal: cap the transfer at, say, +100% of a food's own baseline. Needs a decision before changing the model doc.
- Consumption, default "a bit more veg": raises every estimate by about 1.6× over what Australians eat now. Check this is the default you want.
- Your plants, ALA search: the search answer has no native status, so the app links to the species page instead of saying "native".
- Your plants, timing: no "sowing months" field on purpose (months differ by postcode); a new plant follows "same as…" a catalogue plant or its kind's defaults.
- Icons: only the prototype's 19 plants have their own icon; the other 29 use a generic leaf.
- Garden layout: fruit trees in a raised-bed layout overflow it (citrus takes many squares). Proper garden areas and trees are M1.

## Climate

- Chill hours: Weinberger count (hours ≤ 7.2 °C, May–August) from Linvill hourly estimates; it overstates useful chill in mild coastal and subtropical places. Add the Dynamic model (chill portions) later.
- Chill hours, CBD points: Brisbane 4000 (91 h) comes out above Sydney 2000 (74 h); both are low-chill. The gridded CBD points have similar winter nights and Brisbane's are clearer. Suburbs order as expected (Parramatta 360, Ipswich 309). Not tuned to force an order.
- 3921 (French Island): its point is now set on land (145.40° E, 38.35° S, `POINT_ON_LAND` in scripts/build-climate.mjs), so it has its own climate instead of the Victorian stand-in.
- Chill portions (Dynamic model) are now built alongside chill hours, but fruit records still give chill needs in hours (`climate.chillHours`). Portion ratings per variety (common for stone fruit in research) would let the chill check use portions in mild climates.
- Islands (2898 Lord Howe, 2899 Norfolk, 6798 Christmas, 6799 Cocos): outside SILO's grid; stand-in stations as before.

## Reference calendar

- Engine vs calendar: 141 of 162 city/plant pairs don't agree within ±2 weeks (they are test.todo in src/domain/__tests__/reference-calendar.test.ts; summary in docs/REFERENCE-CALENDAR.md). Tropics: the engine is too strict (it needs ~16 growing weeks after a start, so Darwin's short dry season mostly fails; HQ task "Loosen dry-climate rules"). Subtropics: too generous (it allows starts the sources leave out). Not loosened in D1, on purpose.
- Engine-wide changes don't fix it (13 Dec 2026). A search over the muggy dew point (20–22 °C), growing slack, heat slack, a warm-night start rule for tender crops, and how much of the picking season must fit moved agreement from 21 to at most 24 of 162. The misses come from individual plants' climate rules, now tabled by plant in docs/REFERENCE-CALENDAR.md (`npm run reference`). Check these against sources rather than fitting them to the calendar:
  - **Coriander, `climate.growMax` / `nightMax`:** 175 extra weeks, down to 109 after growMax 27 (13 Dec 2026; see "Climate rules checked against sources"). Parsley (111 extra), mint (129) and nasturtium (77) were checked and kept.
  - **Capsicum, tomato, beans, zucchini, cucumber:** 92–132 missing weeks each, mostly in Darwin, Cairns and Alice Springs. Check `sowMin`, `humidTender` and `growMax` for tropical dry seasons and arid winters.
  - **Alice Springs:** 389 of its 409 weeks off are missing weeks. The rules rule out most crops in both seasons, so check `growMax` (summer maxima about 36 °C) and frost tolerance together.
  - **Lettuce:** 48 missing weeks and no extra ones, so its rules are a little too strict everywhere.
- Sources: Darwin read by eye from NT IS4 (blocked downloads); Alice Springs from ABC's arid zone only (NT IS6 unread); Canberra vegetables from the Canberra Organic Growers Society, a community group; Sydney's Ryde PDF was fetched after the server refused curl. Decide whether to keep these.
- Licences: most calendar sources reserve rights or allow only personal or non-commercial use (Ryde, Darebin, Yarra Ranges, SGA, City of Hobart, COGS, NT). Only Queensland (CC BY 4.0) and Green Adelaide are permissive. We use months as facts, cited, in tests only; confirm that's fine for a paid app.
- Darwin / French marigold: no allowed published source gives sowing or planting months.
- Darwin / zinnia: no allowed published source gives sowing or planting months.
- Darwin / nasturtium: no allowed published source gives sowing or planting months.
- Darwin / cosmos: no allowed published source gives sowing or planting months.
- Darwin / lavender: no allowed published source gives sowing or planting months.
- Cairns / mint: no allowed published source gives sowing or planting months.
- Cairns / French marigold: no allowed published source gives sowing or planting months.
- Cairns / zinnia: no allowed published source gives sowing or planting months.
- Cairns / cosmos: no allowed published source gives sowing or planting months.
- Cairns / lavender: no allowed published source gives sowing or planting months.
- Brisbane / mint: no allowed published source gives sowing or planting months.
- Brisbane / French marigold: no allowed published source gives sowing or planting months.
- Brisbane / zinnia: no allowed published source gives sowing or planting months.
- Brisbane / cosmos: no allowed published source gives sowing or planting months.
- Brisbane / lavender: no allowed published source gives sowing or planting months.
- Lismore / mint: no allowed published source gives sowing or planting months.
- Lismore / French marigold: no allowed published source gives sowing or planting months.
- Lismore / zinnia: no allowed published source gives sowing or planting months.
- Lismore / nasturtium: no allowed published source gives sowing or planting months.
- Lismore / cosmos: no allowed published source gives sowing or planting months.
- Lismore / lavender: no allowed published source gives sowing or planting months.
- Sydney / mint: no allowed published source gives sowing or planting months.
- Sydney / zinnia: no allowed published source gives sowing or planting months.
- Sydney / cosmos: no allowed published source gives sowing or planting months.
- Canberra / zinnia: no allowed published source gives sowing or planting months.
- Canberra / nasturtium: no allowed published source gives sowing or planting months.
- Canberra / cosmos: no allowed published source gives sowing or planting months.
- Canberra / lavender: no allowed published source gives sowing or planting months.
- Melbourne / zinnia: no allowed published source gives sowing or planting months.
- Melbourne / cosmos: no allowed published source gives sowing or planting months.
- Melbourne / lavender: no allowed published source gives sowing or planting months.
- Hobart / zinnia: no allowed published source gives sowing or planting months.
- Hobart / nasturtium: no allowed published source gives sowing or planting months.
- Hobart / cosmos: no allowed published source gives sowing or planting months.
- Hobart / lavender: no allowed published source gives sowing or planting months.
- Adelaide / zinnia: no allowed published source gives sowing or planting months.
- Adelaide / cosmos: no allowed published source gives sowing or planting months.
- Adelaide / lavender: no allowed published source gives sowing or planting months.
- Perth / zinnia: no allowed published source gives sowing or planting months.
- Perth / cosmos: no allowed published source gives sowing or planting months.
- Perth / lavender: no allowed published source gives sowing or planting months.
- Alice Springs / mint: no allowed published source gives sowing or planting months.
- Alice Springs / French marigold: no allowed published source gives sowing or planting months.
- Alice Springs / zinnia: no allowed published source gives sowing or planting months.
- Alice Springs / nasturtium: no allowed published source gives sowing or planting months.
- Alice Springs / cosmos: no allowed published source gives sowing or planting months.
- Alice Springs / lavender: no allowed published source gives sowing or planting months.
- Darwin / all NT-sourced entries: months read by eye from the shaded chart in NT Information Sheet IS4 (2005); the first and last month may be off by one. The PDF couldn't be read as text (the NT sites block automated download). A person should read it and correct `data/reference-calendar.json`.
- Darwin / chives, sunflower: only the ABC tropical zone guide; IS4 doesn't list them.
- Alice Springs / all entries: only the ABC arid zone guide. NT Information Sheet IS6, Vegetable Sowing Calendar for the Alice Springs Region (https://dpir.nt.gov.au/__data/assets/pdf_file/0008/228077/is6_vegetable_calendar_alice_springs_08.pdf), is the right source but its chart could only be seen at low resolution; a person should read it and replace the zone values.
- Alice Springs / tomato, capsicum: ABC arid lists them all year, which looks too wide for frost and summer heat; check against IS6.
- Cairns, Brisbane / all entries: only Queensland climate-zone guides (HWQld school factsheet and ABC); no Cairns or Brisbane calendar found. Cairns council's food-garden PDF was blocked.
- Cairns / tomato: HWQld's Nov 2023 summer sheet marks tomato for Nov-Dec in all zones, against its own Feb-Aug for the tropics.
- Brisbane, Cairns / parsley: HWQld says only "autumn"; read as Mar-May.
- Lismore / all entries: no Northern Rivers source found; ABC subtropical zone used, mapped by us.
- Sydney / carrot: City of Ryde shows only Dec-Apr sowing, no spring window; doubtful.
- Sydney / all entries: Ryde's server refused curl but served the PDF to an ordinary fetch; a person may want to confirm access and keep a copy.
- Canberra / vegetables: from Canberra Organic Growers Society, a community group outside the usual source types; no ACT Government or botanic-garden calendar found. Decide whether to keep it.
- Canberra, Hobart / coriander, mint, French marigold: only SGA's cool-zone monthly prose (weak).
- Hobart / radish: Peter Cundall's guide names radish only in Nov-Dec; ABC cool says all year. Doubtful.
- Hobart / basil, parsley, sunflower: only the ABC cool zone guide.
- Melbourne / mint, nasturtium, coriander, parsley: Darebin gives seasons, not months (spring read as Sep-Nov, autumn as Mar-May).
- Melbourne / tomato, capsicum: four sources span Aug to Jan; Sep-Dec is the majority, but Darebin's August is seed sowing (indoors) and Yarra Ranges is the cooler hills.
- Perth / basil: WasteSorted lists basil in Apr-May and has no lists for Nov-Jan; doubtful. DPIRD Bulletin 4629 (home vegetable guide) would be the better source but its PDF was blocked.
- Perth / mint: only the September list names it.
- Perth / tomato: WasteSorted's March list names tomato, against its own table.
- Perth, Adelaide, Sydney, Melbourne / ABC and SGA values: mapped by us to the temperate zone; SGA's own zone wording for Perth and Adelaide is inconsistent between months.
- Adelaide / all entries: Green Adelaide's web page says "plant"; its companion PDF chart is headed as seed-sowing months. Sowing assumed.
- French marigold / all cities except Sydney: from SGA, which mostly says "marigolds" without naming the type.
- Zinnia, cosmos / all cities, lavender / all but Sydney: no allowed source gives months. Seed-packet zone charts (Yates, The Seed Collection) are cross-check only.
- PIRSA, NSW DPI, Agriculture Victoria, Queensland DAF, WA DPIRD, Tasmania NRE: no home-garden sowing calendar found for these cities (DPIRD's bulletin PDF was blocked), so none is cited.
- Licences: ABC's Terms of Use page blocked automated access, so the ABC licence (Gardening Australia and ABC Hobart) is unchecked. Most other sources reserve rights or allow only personal or non-commercial use; we use months as facts with citations. A person should confirm this is acceptable for a commercial app.

## Consumption model

- **All split baselines (rebuilt 13 Dec 2026):** each food's typical is its ABS group × a share PlantKeeper assumed in round numbers (carrot 60%, sweet potato 25% and beetroot 5% of 243; lettuce 40%, asparagus 4%, silverbeet and kale 2% each of 244; beans 40% and snow peas 8% of 245; pumpkin 25%, cucumber 15%, capsicum 12% and zucchini 8% of 247; apple 75% of pome fruit; strawberry 40% of berries; lemon 10% and lime 5% of citrus; passionfruit 1% of tropical fruit). Low = 0.6 ×, high = 1.5 × (2 × for leafy greens). Every share is a guess: a sourced per-food figure (Hort Innovation with permission, or ABS minor groups on request) would replace them.
- **Hort Innovation, permission (HQ task, emailed 13 Dec 2026):** its website terms forbid reproducing, publishing, distributing or automated extraction of content, and AI development, without written consent. Note: the repo is public, so the earlier Hort-based baselines (12–13 Dec 2026) are visible in git history; the email disclosed how the figures were collected.
- **All foods, gPerPersonDay:** ABS publishes only AUSNUT sub-major groups (e.g. "Carrot and similar root vegetables"), so only tomato (246) and potato (241) have a direct ABS figure; every other food is an assumed share. Ask ABS whether minor-group (5-digit AUSNUT) figures are available on request.
- **Leafy vegetables, under-recorded:** ABS leaf and stalk vegetables (12.7 g a day) looks low for how much salad and greens people eat (loose produce in scanner data?). Lettuce, silverbeet, kale and asparagus get a wider high (2 ×).
- **Tomato and potato, typical:** the ABS groups include processed products (canned tomato and paste; frozen chips), counted at product weight, not fresh weight. The tomato baseline may partly double-count passata the family makes (preserves are added on top).
- **Beetroot, typical:** 5% of ABS 243 (1.1 g a day) is a guess; the group includes canned beetroot, which Australians eat a lot of.
- **Silverbeet, kale, typical:** 2% each of ABS leaf and stalk vegetables is a guess. AUSNUT may put kale with the brassicas (242), not leaf vegetables.
- **Broccoli, cabbage, typical (added 13 Dec 2026):** ABS gives only the brassica group (cabbage, cauliflower, broccoli and similar, 12.5 g a day in 2024-25). The shares (broccoli 40%, cabbage 30%, the rest cauliflower, Brussels sprouts and Asian brassicas) are assumptions, so low and high are wide. A minor-group figure from ABS, or Hort Innovation's split once permission is recorded, would replace them.
- **Cauliflower, fennel, eggplant, onion, rockmelon, typical (added 13 Dec 2026):** no per-food national figure used. Cauliflower takes an assumed 20% of the ABS brassica group; the others are assumptions inside their ABS group or category (onion 12 g a day within 'other vegetables' 22.2 g; eggplant 2 g; fennel 0.3 g; rockmelon 6 g). Onion matters most: it's a staple, and a sourced per-food figure would change the Feed my family numbers noticeably.
- **Sweet corn, typical (added 13 Dec 2026):** no national figure used; 2 g a day is an assumption. ABS's release page doesn't name sweet corn in any vegetable group; which AUSNUT group holds fresh and canned sweet corn wasn't checked in the AUSNUT food details.
- **Snow peas, typical:** 8% of ABS peas and beans (taken as snow peas plus sugar snaps) is a guess; most of the group is frozen peas and dried or canned beans.
- **Lemon, lime, typical:** 10% and 5% of ABS citrus (18.9 g a day, mostly oranges and mandarins) are guesses.
- **Radish, spring onion, warrigal greens, fig, feijoa, mulberry, rhubarb:** no national figure; the baselines are assumptions (confidence low).
- **All herbs (basil, parsley, coriander, mint, chives, rosemary, thyme, oregano, sage, lemongrass, vietnamese-mint, garlic-chives, perennial-basil, lemon-myrtle, nasturtium):** per-herb amounts are assumptions (uses a week × about 3 g fresh per person per use; 1–2 g for woody herbs). Together they make about 2.4 g a day. Low is half typical, high twice: no national per-herb figure is used.
- **Herbs, category:** ABS counts fresh herbs inside leaf and stalk vegetables (AUSNUT 24403) and doesn't publish them separately. Dried herbs and spices (313) are left out.
- **Categories, judgement:** celery, mushrooms, sweet corn and all ABS vegetable dishes (249, which includes some salads) are counted as cooking veg; avocado (ABS counts it as a vegetable) as salad; onion and pumpkin as roots and storage; rhubarb as fruit (as AUSNUT does).
- **All foods, season and storage:** judgements, lightly backed by ABS monthly data (Table 1.2). Leaf and stalk vegetables peak in summer and brassicas in winter by about 15%. Tomato, carrot and potato vary by under 10%. No curve per food.
- **Fruit, high:** 1.3 × ABS, a judgement: home-grown fruit and eating out are unmeasured anywhere.
- **Home-grown share:** no source found for how much of Australians' vegetables or fruit is home-grown; "high" allows for it only by judgement.
- **Serves, 0-3:** the guidelines give no serves for babies under 1. The band uses the toddler (1–2) and 2–3 values, with fruit averaged (0.75).
- **Serves, 9-13 boys:** 5.2 is a years-weighted average of 9–11 (5) and 12–13 (5.5); it isn't a guideline figure.
- **Serves, revision:** the revised Australian Dietary Guidelines (consultation closes 18 February 2027, final in 2027) may change the serves. Swap serves.json when they're final.
- **Eat for Health, licence:** the copyright page says CC BY applies only to material marked CC BY (and names it "3.4 international" while linking 4.0). The serves pages weren't seen to carry the mark. We use the figures as facts with attribution; confirm with NHMRC if needed.
- **Preserves, all:** conversions come from US tested recipes (NCHFP, Colorado State, Utah State); no Australian government or university guide with yields was found. Cup-to-gram conversions (about 237 g per cup of crushed fruit) and apple weight (180 g) are assumptions.
- **Preserves, chutney:** only two recipes, which differ two-fold (0.37 vs 0.77 kg per 500 ml); confidence low.
- **Preserves, passata:** the model doc's test "20 litres adds about 30–40 kg" holds for passata (30–36 kg). A thin sauce reaches 48 kg and a thick sauce about 62 kg; suggest the test accepts 30–48 kg.
- **Preserves, dried apple:** the Virginia Tech figure (20 lb to 2 lb) came from a search summary and wasn't read in the source; Utah State gives 6.25:1 vs Colorado State's 9.6:1.
- **Sources, licences:** NCHFP and Colorado State pages are "all rights reserved" with no reuse terms; we cite single quantities as facts. The Utah State copyright page wasn't read (licenceChecked null).
- **AUSNUT licence:** the FSANZ copyright page says CC BY 4.0 for site material but doesn't name AUSNUT; confirm. Note it differs from the Food Composition Database user licence (CC BY-SA 3.0 AU).

## By plant

### Chilli (drafted 14 Dec 2026)

- Chilli, yield: no hot-chilli yield figure in a registered source (PSU and LSU list bell or cubanelle only; the UVM PDF couldn't be read; MSU blocked). Set to null.
- Chilli, climate.sowMin / growMax: Claude's settings (17 and 36) from ABC (flower drop over 38 °C), ABC Organic Gardener (soil above 18 °C) and RHS (nights above 12–15 °C); no Australian source gives a mean-temperature threshold. Needs checking against a sowing calendar, especially for the tropics.
- Chilli, climate.humidTender: set true because ABC Organic Gardener says chillies are harder in humid climates, but chillies are widely grown in the NT and north Queensland; this may wrongly block wet-season planting in the tropics. NT Government capsicum-and-chilli page (says chillies grow where it's 15–32 °C, all year around Darwin, per search snippets) refused automated reading.
- Chilli, life.cycle: set perennial (short-lived, lifespan 1–3 years) per ABC and ABC Organic Gardener; capsicum is recorded as annual. Decide which the engine should use.
- Chilli, identity.latin: Capsicum frutescens (bird's eye) not confirmed on an Australian page read; C. chinense (habanero) is grown too and not covered.
- Chilli, start: sow depth not given by any source read (only "a thin layer of mix"); germTempC [18, 21] rests on ABC Organic Gardener (above 18 °C) and RHS (about 21 °C).
- Chilli, site.ph and space.heightCm / spreadCm: not given by any source read; Claude's general knowledge.
- Chilli, safety.pets: no Capsicum species on the ASPCA list (only Solanum pseudocapsicum, "ornamental pepper", a different plant that is toxic); left unknown.
- Chilli, sources: NT Government (nt.gov.au, daf.nt.gov.au), WA DPIRD (agric.wa.gov.au chilli page 404) and Queensland DPI eResearch archive (capsicum/chilli kit, Anubis bot block) refused or failed; SGA has no chilli page of its own (covered on its capsicum page).
- Chilli, problems: WA DPIRD Qfly host list names C. annuum and C. frutescens (seen in search snippets only); could be cited if the PDF can be read.
- Chilli, climate (engine check, 14 Dec 2026): with these rules it can start in Darwin only in the early dry season (9 weeks); the NT reportedly grows chillies all year around Darwin. Revisit with humidTender once an NT page can be read.


### Climate rules checked against sources (13 Dec 2026)

- Coriander, climate.growMax: 31 → 27 from a US figure for leafy greens in general (USU, about 27 °C highs start bolting) plus ABC and SGA saying it bolts in warm weather; confidence stays low. The reference calendar's Sep–Dec rows for Brisbane, Lismore and Alice Springs contradict every heat-bolting source; Darwin grows it at dry-season highs of about 31 °C, so day length or humidity probably matter too.
- Parsley, mint, nasturtium: kept. Their extra weeks are mostly winter starts and northern cities, not hot months, and calendars disagree with each other. Mint: no figure for a higher sowMin to reflect cool-weather die-back. Nasturtium: SGA plants it right through summer in Perth and Adelaide, while UF/IFAS says it declines in heat.

### Problems: pests, diseases and disorders (added 13 Dec 2026)

- 53 of 56 food plants have a `problems` group (ADR 0009); cosmos, Vietnamese mint and perennial basil have none (no Australian source named any), and confidence is mostly medium or low because NSW DPI, Agriculture Victoria, WA DPIRD, NT and Qld DAF pages refused automated reading. Signs marked as general knowledge in the source notes need a person to check.
- Cosmos, problems: no Australian source read names its pests or diseases (ABC plant finder and cut-flower article list none); left without problems. Aphids and powdery mildew are likely candidates to source.
- Vietnamese mint, problems: ABC pages read mention only rampant spread, no pests or diseases; left without problems. Needs an Australian source (e.g. on rust, snails, frost or drying out).
- Carrot, problems: SGA names carrot fly, but carrot rust fly (Psila rosae) is not thought to be established in Australia; left out. Carrot pests (aphids, carrot weevil, cutworm) need an Australian source.
- Apple, problems: apple scab leaf spots and leaf-litter clean-up are general knowledge (Agriculture Victoria apple scab page refused automated reading); ABC's builder's-lime spray for scab left out as untested. Apple scab is not established in WA, where it should be reported, not treated.
- Potato, problems: potato moth controls (hill to keep tubers covered, move dug tubers out of the sun) are general knowledge; the NSW DPI potato moth Agfact refused automated reading. Tomato-potato psyllid not covered.
- Rockmelon, problems: no Australian source read names fruit fly, pumpkin beetle or downy mildew on rockmelon; ABC plant finder names only "rats and beetles". Rot on wet soil leans on ABC watermelon advice and a US page.
- Mint, problems: rust signs come from USU (US) and RHS (UK); the only Australian source (ABC plant finder) names rust without signs.
- Oregano, problems: wet-soil advice is from an ABC piece on potted mint-family herbs that doesn't name oregano; no Australian source names oregano pests or diseases.
- Lemongrass, problems: rot and spider mites come from a US (UF/IFAS) page; only winter dieback has an Australian source.
- Sweet corn, problems: SGA suggests derris dust for earworm; left out (it is a chemical dust; the brief keeps to gentler methods). Possums and cockatoos on corn not sourced.
- Asparagus, problems: only snails and slugs and thin spears are sourced (Australian sources say few pests); NSW DPI's organic asparagus guide (thrips, Rutherglen bug, crown rots, fern spot, rust in Qld) wasn't readable automatically and should be checked by hand.
- Broccoli, problems: clubroot signs (stunting, failed crop) are from ABC; swollen, club-shaped roots aren't described in a source we read. Water-stress signs (wilting, small heads) are inferred.
- Broccoli, problems: cabbage moth and diamondback moth caterpillars (which bore into hearts) are likely as common as cabbage white but no readable Australian source was found; state pages (agvic, WA DPIRD) refused automated reading.
- Cauliflower, problems: same gaps as broccoli (clubroot signs, cabbage moth); bolting entry leans on one ABC remark plus SGA's water-stress note.
- Cucumber, problems: Queensland fruit fly (and melon fly in Qld) attack cucurbits, but no page we could read named cucumber as a host; add if a state source confirms.
- Pumpkin, problems: downy mildew is named by SGA without detail, so it isn't listed; fruit fly and melon fly host status unconfirmed (as for cucumber).
- Fig, problems: SGA treats fig rust and anthracnose with copper sprays, left out under the no-product rule; fig blister mite, dried fruit beetle and root knot nematode named by SGA but not listed.
- Mulberry, problems: Queensland fruit fly host status is inferred from an ABC Perth segment that handled a mulberry as host fruit; mulberry isn't in any host list we read. Birds entry rests on one ABC News rural story plus general netting advice. Confidence low.
- Rosemary, problems: "Dieback in humid weather" signs aren't described in the ABC source (it only says disease is worse in humid summers); root rot signs come from general Phytophthora pages that don't name rosemary.
- Lavender, problems: root rot signs come from ABC's general root rot page, which doesn't name lavender; no Australian source lists lavender pests.
- Spring onion, problems: thrips, downy mildew and bolting are from SGA's bulb onion page and general thrips advice; nothing specific to spring onions was found. SGA also names white rot (soil-borne, alliums), left out because no source we read described its signs.
- Warrigal greens, problems: sources call it pest-resistant; waterlogging signs are inferred from ABC's "wet feet" flag. Confidence low.
- Parsley, problems: ABC lists "chewing insects" without naming them; the caterpillar entry is generic.
- Passionfruit, problems: Queensland fruit fly, passionvine hopper, woodiness virus and fusarium wilt are not drafted; the NT and Qld DAF pages that cover them refused automated reading (a person should read nt.gov.au passionfruit and the 2011 Qld Passionfruit Growing Guide).
- Lime, problems: bronze orange bug (spined citrus bug) and fruit fly are not drafted; no Australian page read in this session covered them for home limes. Citrus problems are sourced from general citrus pages, not lime-specific ones.
- Lemon myrtle, problems: no home-garden page read names lemon myrtle as a myrtle rust host (SGA covers the myrtle family generally; the host evidence is a research abstract on commercial clones). Agriculture Victoria, NSW DPI and DCCEEW myrtle rust pages refused automated reading or timed out. Psyllids and scale are not covered.
- Strawberry, problems: birds (the commonest loss for beginners) are not drafted; SGA's netting page is members-only and no other page read covered them.
- Nasturtium, problems: only disorders drafted; aphids and cabbage white caterpillars on nasturtium (often grown as a trap crop) have no Australian source yet.
- Garlic chives, problems: onion rust is applied because garlic chives are an allium (the PHA sheet names chives, not garlic chives); self-seeding and weediness are unsourced.
- Chives, problems: the onion rust fix (cut off and bin leaves) is general practice, not from the PHA sheet; thrips are not covered.
- Sage, problems: no Australian source names any pest or disease for sage; entries are growing disorders from ABC and SGA, rotting in wet soil is backed only by a US page. Powdery mildew and root rot are unsourced.
- Thyme, problems: humidity damage to woolly thymes comes only from a US page (Clemson).
- Eggplant, problems: 28-spotted ladybird is sourced from ABC Organic Gardener without a region; it's mainly a pest in warm eastern areas, which needs a state source.
- Radish, problems: the caterpillar fix comes from SGA's cabbage page; split roots and roots that don't swell come only from the RHS (UK).
- Zinnia, problems: the powdery mildew fix comes from SGA's general mildew page (zinnia not named).
- Basil, problems: no Australian page read named a basil disease (downy mildew, fusarium wilt); only snails, slugs, caterpillars and growing disorders are drafted.
- Perennial basil, problems: no Australian source found that names its pests or diseases (ABC and Daley's only note frost tenderness); left without `problems`.
- Rhubarb, problems: crown rot signs ("stalks collapse, crown goes soft") are general knowledge; the WA DPIRD rhubarb page (crown rot from Rhizoctonia or Phytophthora) now returns 404, so only "keep the crown at soil level, good drainage" is sourced.
- Onion, problems: downy mildew and white rot signs are general knowledge (SGA names both but gives no symptoms); NSW DPI onion thrips page refused automated reading (403).
- Marigold, problems: only a US extension page (Clemson) names marigold pests; Australian pages (SGA snails, mites, aphids) are general, not marigold-specific.
- Beans, problems: SGA calls halo blight fungal, but it is a bacterial disease; checked only that it is a "disease". Bean fly has one Australian source (ABC); a state department page would firm it up. 28-spotted ladybird on beans not added (ABC says bean family is a host; unconfirmed for Phaseolus).
- Lemon, problems: bronze orange bug signs (colour, smell) rest on ABC "I Spy True Bugs", which gives few signs; fruit fly not listed for lemon although ABC citrus care mentions it.
- Feijoa, problems: only ABC sources; SGA's fruit fly page doesn't name feijoa as a host.
- Zucchini, problems: no source names fruit fly or 28-spotted ladybird on zucchini; left out.

### Cauliflower, fennel, eggplant, rockmelon, onion (added 13 Dec 2026)

- Fennel, safety/beginner: common fennel (Foeniculum vulgare) is a declared weed in Tasmania (import, sale and distribution prohibited; NRE page) and listed as a declared noxious weed in Victoria on an archived VRO page (current Victorian status not checked); environmental weed in Qld, NSW and the ACT per secondary sources. No source said whether Florence fennel (var. azoricum) is exempt or covered; check with Tas NRE and Agriculture Victoria before shipping. The app may need to warn or hide fennel by state.
- Fennel, climate: sowMin 10 and growMax 27 are estimates from US/UK bolting notes (heat, long days, cold snaps) and USU soil temperatures; no Australian source gave temperatures or a sowing calendar. Check against a published Australian calendar.
- Fennel, yield: no yield figure in Cornell, UVM or other registered yield sources; yield null.
- Fennel, start: sow depth differs between sources (USU 6 mm, Organic Gardener 8 mm, RHS 15 mm); best beginner method (direct seed vs seedling) is disputed: USU prefers direct seed, ABC presenters plant seedlings in a furrow.
- Fennel, harvest: time to harvest varies widely (ABC plant finder 10–12 weeks; ABC 2015 episode four to eight weeks after planting seedlings; another ABC episode about 15 weeks from a spring sowing; USU 60–90 days); keepsDays is an estimate.
- Fennel, space: height, spread and root depth are estimates; no allowed source gave them for Florence fennel.
- Fennel, neighbours: only tomato (SGA lore) kept apart; prototype keep-aparts for beans and coriander have no source found. Companion claims for fennel (said to inhibit most crops) are lore only.
- Fennel, safety: ASPCA lists Foeniculum vulgare as non-toxic for dogs, cats and horses; chickens unknown.
- Cauliflower, climate: sowMin 10 and growMax 25 are our reading of Qld DAF (best at a mean of 15–20 °C, quality falls above 27 °C) and LSU (buttoning after 10+ days at 2–10 °C; curd quality drops above 20 °C). Tropical/heat-tolerant varieties could stretch growMax; none listed.
- Cauliflower, harvest: days to first pick (84 from seedlings) is from SGA and ABC "12 weeks or more"; full-size, late varieties take much longer (BHG, not cited, says 14–18 weeks). Days from sowing not sourced; consider variety maturity groups (early, mid, late, mini).
- Cauliflower, yield: Cornell gives about 0.8 kg a plant; low and high scaled from UVM farm yields (US). No Australian home-garden figure.
- Cauliflower, start: no germination temperature or days from an allowed source (LSU gives only an optimum of 29 °C); germTempC and germDays left out.
- Cauliflower, space: height, spread and pot size are estimates. Spacing varies (SGA 40 cm, ABC 50 cm with 60 cm rows, ABC mini types six per square metre).
- Cauliflower, neighbours: dill (SGA brassica companion) and rue not in catalogue; dropped.
- Cauliflower, care: no "blanch" care kind; blanching is entered as "tie in". A blanch or earth-up kind would also suit fennel (entered as "mulch").
- Cauliflower, identity: Botrytis Group name not on a fetched page (USDA gives species only); SARE and others use it.
- NT DAF cauliflower agnotes (daf.nt.gov.au) and the UMN cauliflower page refused automated reading (403). SGA has no fennel growing guide.
- Eggplant, start.methods: no allowed source gave sowing depth or germination days; left out.
- Eggplant, climate.sowMin: 18 °C is Claude's setting (SGA: needs more warmth than tomatoes; ABC: soil at least 24 °C to germinate); check against published sowing calendars.
- Eggplant, climate.humidTender: left unset (ABC Top End page says it fruits through wet and dry); confirm it copes with humid summers.
- Eggplant, space.heightCm / spreadCm / rootDepthCm / pot: Claude's estimates; no allowed source gave them.
- Eggplant, safety.toxicParts: leaves, stems and flowers listed from general nightshade knowledge; no source read. Solanum melongena isn't on the ASPCA lists, so pets are unknown.
- Eggplant, care: Australian pests named only from SGA (caterpillars, thrips, possums, fruit fly) and ABC (aphids); 28-spotted ladybird and mites are likely but not sourced.
- Eggplant, harvest.pickWeeks: 10 weeks is an estimate; picking runs until the weather cools.
- Eggplant, neighbours: basil and marigold are traditional only; SGA gives no named companion list.
- Eggplant, start/climate: NSW DPI eggplant Primefact (dpi.nsw.gov.au) refused automated reading (403); it has climate and spacing figures worth adding.
- Rockmelon, all groups: no full Australian home-garden guide read. SGA has no melon page (404); NT DAF FG5 rockmelon note and the NT sweet melons page refused (403); Qld DPI eRA rockmelon guide blocked by bot protection. Start, space and climate lean on Clemson and Penn State.
- Rockmelon, identity.latin: ABC says Cucumis melo cantaloupensis, but Australian netted rockmelons are usually put in the Reticulatus Group; settle the group name.
- Rockmelon, climate.sowMin: 18 °C is Claude's setting from soil 16–18 °C (Clemson), above 20 °C for melon seed (ABC mini melons page) and a best range of 18–35 °C (Penn State).
- Rockmelon, start.germTempC: upper value 30 °C is an estimate; germination days not found.
- Rockmelon, space: squares, spread, root depth and pot size are estimates; trellis growing (with slings) not covered for rockmelon in a source read.
- Rockmelon, care: Australian pests (pumpkin beetle, fruit fly, 28-spotted ladybird) not sourced; only beetles, rats (ABC) and aphids and cucumber beetles (US) are named.
- Rockmelon, harvest.signs: rind colour change and smell are general knowledge; only tendril, slip and ease of picking are sourced.
- Rockmelon, harvest.pickWeeks / keepsDays: 4 weeks is an estimate; keepsDays low end is a guess for home fridges (Penn State gives 14–21 days in cool commercial storage).
- Rockmelon, neighbours: cucumber prototype listed melon as a companion while this record keeps pumpkin apart for shared mildew; settle cucurbit pairings.
- Eggplant and rockmelon, yield: UVM per-acre commercial figures converted to kg/m²; the Cornell home-garden sheet's text extraction was scrambled, so its eggplant and muskmelon rows weren't used.
- Onion, climate.dayLength: the plant page now recommends short-day varieties north of 35° S and intermediate south of it (Qld DAF; `src/domain/dayLength.ts`), and mentions later southern varieties south of 38° (the 38° line is our judgement). The planting window still comes from temperatures only, not from the variety type.
- Onion, climate.dayLength: the "long-day in the far south (Tasmania, southern Victoria)" grouping isn't directly sourced. QLD DAF's QMDB summary says true long-day onions (45°+) aren't really grown in Australia and calls late South Australian varieties "early long day" (15 h+); it names Tasmanian crops as intermediate (e.g. Red Emperor). Southern Harvest's guide reportedly lists Tasmania as long-day only, but its page refused automated reading (HTTP 429). Needs a Tasmanian or Victorian source (Tas NRE, Agriculture Victoria).
- **Onion, climate:** fixed 13 Dec 2026 with a start-while-days-shorten rule (ADR 0010) instead of a lower growMax, which would have made the Queensland crop impossible. Correction to the earlier note: cold (about 9–13 °C on large plants), not heat, makes onions bolt; warm late sowings give small bulbs. Check: the 56-day tail after the shortest day is our reading of southern winter sowings, not a published figure.
- Onion, climate.sowMin/growMax/humidTender: Claude's estimates (7 °C from the germination minimum; 30 °C because bulbs mature through warm weather; humid-tender from downy mildew and the "cool and dry" preference). No source gives these as engine numbers; check against Australian sowing calendars.
- Onion, harvest.daysToFirstPick: 160 days from planting out seedlings is inferred from SGA's six to eight months from seed and Cornell's 8–10 weeks to transplant; check against a source that counts from transplanting.
- Onion, yield: UVM commercial dry-bulb figures (3.4/4.5/5.6 kg/m²) with QLD DAF state averages as a cross-check; home-garden yields likely lower. Needs a home-garden figure (Csortan 2020 or Edmondson 2020).
- Onion, start.germDays/germTempC: from Cornell (US: 4–5 days, 7–35 °C) and SGA (about two weeks direct-sown); no Australian germination temperature source read.
- Onion, sources: the NT DITT onion agnote (daf.nt.gov.au …/764.pdf) refused automated reading (403) and the QLD DAF ERA onion info kit pages are behind bot protection; both would help with northern short-day timing.
- Onion, neighbours: SGA's "good companion that repels pests" claim is traditional; carrot (common lore against carrot fly) left out because no source read here supports it.

### Sweet corn, broccoli, cabbage (added 13 Dec 2026)

- **All three:**
  - Not in the consumption baselines (`data/consumption/baselines.json`), so Feed my family doesn't count them yet.
  - No icons yet.
  - Pets are `unknown`: ASPCA doesn't list *Zea mays* or *Brassica oleracea*.
- **Sweet corn:**
  - `climate.sowMin` of 16 °C is our air-temperature estimate between the soil thresholds for normal (12 °C) and supersweet (18 °C) types. It gives Hobart only January, which is probably too strict.
  - No yield or ears-per-plant figure from an allowed source.
  - Storage differs a lot by sweetness type (1–10 days).
- **Broccoli:**
  - The group name conflicts: Italica (Queensland DAF, common usage) or Botrytis (ABC's brassica page).
  - No height, spread or yield figure from an allowed source. The height and pot size in the record are estimates.
  - The engine says "not suited" in Darwin. Check whether a dry-season crop is possible there.
- **Cabbage:**
  - The bolting trigger differs between sources: below 4 °C for about 5 weeks (Queensland DAF) or 10+ days at 2–10 °C (Clemson).
  - Height and spread are estimates.
  - Its brassica sowing depth comes from LSU only. Cornell's depths were garbled when the text was extracted.
- **Pages that refused automated reading:** the NSW DPI cabbage and sweet corn pages, the NT DAF sweet corn, broccoli and cabbage PDFs, the WA DPIRD cabbage PDF, and the Queensland DAF growers' handbooks. Reading them would lift confidence.

### Tomato, capsicum, cucumber, zucchini, pumpkin, beans, snow peas, lettuce

- All batch a plants, sources: NSW DPI, NT, and Qld DPI (eRA) pages and PDFs refused automated fetches (403 or bot check), so no state agriculture source except one WA farmnote. Records lean on SGA and ABC Gardening Australia; a state-department check would raise confidence.
- All batch a plants, start: no source read gave sow depth in mm or a germination temperature range, except snow peas (depth) and capsicum (about 20–21 °C soil, used as germTempC). Tomato, cucumber, zucchini, pumpkin, beans and lettuce lack sowDepthMm and germTempC.
- All batch a plants, safety: ASPCA covers dogs, cats and horses only; chickens are `unknown` throughout.
- All batch a plants, value: retail prices are rough estimates, not checked against a shop.
- All batch a plants, space: rootDepthCm and most pot sizes are Claude's estimates; squares are kept from the prototype (zucchini's 6 squares looks small for a 1 m spread).
- Tomato, climate: sources give soil at least 16 °C (18–20 better) to plant out; prototype sowMin 14 (air mean) kept. Check against sowing calendars.
- Tomato, start.sowDepthMm and germTempC: not found in a source read.
- Tomato, site.ph: SGA gives 6.5–6.7, ABC Top Tomato Tips says neutral, another ABC page (seen only in a search summary) says 5–6.5; record uses 6–7.
- Tomato, space.spacingCm: from the Cornell (US) table only; no Australian spacing read.
- Tomato, yield: Cornell 10–20 lb per staked plant (US) looks high for Australian home gardens; low confidence.
- Tomato, neighbours: fennel and cabbage (prototype keep-aparts) not in catalogue; dropped. Basil and marigold benefits are lore.
- Tomato, harvest.keepsDays: not from a source.
- Capsicum, climate: SGA says sow all year in warm frost-free areas, but prototype humidTender true would keep it out of muggy weeks; kept, check against tropical calendars.
- Capsicum, life: perennial in frost-free areas (ABC); recorded as annual.
- Capsicum, harvest.daysToFirstPick: 70 from the prototype; an ABC plant-finder page (seen only in a search summary) gives about 12 weeks from sowing.
- Capsicum, site.ph: not in any source read.
- Capsicum, safety: not on the ASPCA list; pet risk `unknown`.
- Capsicum, neighbours: fennel (prototype keep-apart) not in catalogue; dropped.
- Cucumber, yield: Cornell gives 4 fruit per plant, no weight; `yield: null`.
- Cucumber, neighbours: corn and melon (prototype) not in catalogue; dropped. ABC also suggests sweet corn as a living stake.
- Cucumber, site.ph: not in any source read.
- Cucumber, Zucchini, Pumpkin, safety.children: "don't eat very bitter fruit" (cucurbitacin) is general knowledge; needs a source.
- Zucchini, yield: Cornell gives 4–5 fruit per plant, no weight; `yield: null`.
- Zucchini, site.ph and harvest.keepsDays: not from a source.
- Zucchini, neighbours: corn (prototype three-sisters partner) not in catalogue; dropped.
- Pumpkin, climate: sowMin 16, growMax 35 and humidTender are Claude's reading of ABC (soil 15 °C or more; above 22 °C to mature; mildew in humid weather). Check against sowing calendars, especially the subtropics where ABC sows from late winter.
- Pumpkin, identity: one record covers C. maxima and C. moschata (and Jap types); decide whether the app needs one record or several.
- Pumpkin, yield: mix of Cornell winter squash (10 lb per plant) and Penn State butternut and buttercup trials (US); typical 6 kg is Claude's middle value.
- Pumpkin, safety: ASPCA has no 'pumpkin' entry; `safe` is based on the buttercup squash (C. maxima) and zucchini (C. pepo) entries. No C. moschata entry seen.
- Beans, start: SGA says don't pre-soak bean seed; an ABC episode says soak overnight. Left out of `needs`.
- Beans, start.sowDepthMm: ABC says about two knuckles deep; no figure in mm.
- Beans, yield: Cornell gives one figure (4 oz per plant); low, typical and high are the same.
- Beans, safety: raw dried bean seeds (lectins) as a toxic part is general knowledge; needs a source. Not on the ASPCA list.
- Beans, neighbours: corn (prototype) not in catalogue; dropped. Onion keep-apart mapped to spring-onion and garlic.
- Snow peas, climate: sowMin 8 is Claude's estimate (WA farmnote: soil 10 °C minimum for growth); growMax 30 from the farmnote's pollination limit; frostTender false although frost damages flowers and pods. Check against sowing calendars.
- Snow peas, start: sow depth differs between sources (WA 2–3 cm, ABC 1–2 cm and 5 cm); used 25 mm.
- Snow peas, harvest: first pick from 6–7 weeks (ABC summary) to 11–14 weeks (SGA); WA says 8–12 weeks. Used 70 days.
- Snow peas, yield: from commercial WA yields (2–7 t/ha); home gardens may differ.
- Snow peas, identity: Pisum sativum is now often treated as Lathyrus oleraceus; confirm which name to show.
- Snow peas, neighbours: cabbage, cauliflower, corn, eggplant and shallots (SGA pea companions and keep-aparts) not in catalogue; dropped.
- Snow peas, safety: not on the ASPCA list; pet risk `unknown`.
- Lettuce, start: lettuce seed's need for light and its failure to germinate in heat are not from a source read; `needs` left empty.
- Lettuce, yield: Cornell gives "1 plant" per plant, no weight; `yield: null`. Csortan 2020 supplementary tables not read.
- Lettuce, space: spacing from the Cornell (US) table only.
- Lettuce, safety: not on the ASPCA list; pet risk `unknown`.
- Yield, batch a: the MSU Table 4 PDF returned no text, so it wasn't used; Cornell and Penn State tables used instead.

### Carrot, radish, beetroot, potato, sweet potato, garlic, spring onion, silverbeet

- All batch b, sources: NSW DPI (Primefact 259, garlic), WA DPIRD (home vegetable bulletin 4629), NT sowing calendars and Agnote 759 (carrots) all refuse automated fetching; a person should read them, since each would raise confidence to high.
- All batch b, climate: sowMin/growMax for the new plants (beetroot, potato, sweet-potato, garlic, spring-onion, silverbeet) are estimates from the seasonal sowing windows in SGA pages, not from published temperature thresholds. Check against a sowing calendar.
- All batch b, safety.pets.chickens: ASPCA doesn't cover chickens; set to unknown everywhere.
- All batch b, yield: converted from LSU AgCenter (Louisiana) per-100-ft-row figures to per plant at our own in-row spacing. US conditions; rough. No Australian per-crop yield found (Csortan 2020 reports by garden type, not crop).
- Carrot, climate: kept prototype values (sowMin 10, growMax 30, humidTender true). SGA says warm areas can sow all year except mid-summer, which fits; humidTender has no source.
- Carrot, start.sowDepthMm: SGA describes a 2 cm trench half-filled with mix; another (unread) NT page reportedly says 0.5 cm. Set 6 mm; check.
- Carrot, site.ph: no pH in the sources read; [6, 7.5] is general knowledge.
- Carrot, neighbours: prototype companion "onion" isn't in the catalogue; replaced with spring-onion (SGA: spring onions as carrot fly decoys).
- Carrot, harvest.daysToFirstPick: prototype had 75; SGA says from about 8 weeks, all lifted by 16 to 18 weeks. Set 70.
- Radish, safety.pets: ASPCA has no radish (Raphanus sativus) entry; all unknown.
- Radish, harvest.daysToFirstPick: prototype had 28; ABC says about 6 weeks. Set 30 (small round types); long types take longer.
- Radish, neighbours: radish as a row marker for carrot and silverbeet was seen only in a search snippet; the ABC page it was attributed to didn't contain it. Kept as practical (spacing and timing), unsourced.
- Radish, climate: kept prototype values (sowMin 8, growMax 32). ABC suggests cool-season sowing; fine.
- Beetroot, climate: estimated sowMin 10, growMax 30. SGA says warm areas can sow all year avoiding very wet periods; no temperature figure.
- Beetroot, start.methods: SGA and ABC differ on depth and spacing (SGA 2 cm deep, thin to 6 to 8 cm; ABC 1 to 2 cm, sow 5 to 10 cm apart, one ABC transcript says thin to 20 to 30 cm, which looks wrong). Check.
- Beetroot, harvest.daysToFirstPick: ABC plant finder 8 to 10 weeks, SGA about 10 weeks, an older ABC transcript about 15 weeks. Set 60.
- Beetroot and silverbeet, identity.family: SGA says Amaranthaceae; ABC and ASPCA say Chenopodiaceae (older family). Used Amaranthaceae.
- Potato, safety.pets: ASPCA has no Solanum tuberosum page (the URL lands on the index). Dogs/cats set "mild" from an ASPCA article saying raw potato upsets pets; leaves, stems and green tubers contain solanine and may deserve "toxic". Needs a vet source.
- Potato, climate: estimated sowMin 10, growMax 30, frostTender true. SGA: warm areas plant in the cooler months; ABC: in frosty areas plant before spring only where frost allows. No temperature thresholds read.
- Potato, site.ph: SGA gives about 5.5 to 6 (to avoid scab); some guides allow up to 6.5.
- Potato, space: SGA says 25 cm apart; ABC says 40 cm apart with 40 to 50 cm between trenches. Used 25 x 50.
- Potato, care: potato moth, aphids and blight named from general knowledge, not from the pages read.
- Sweet potato, climate: sowMin 18 estimated from NT (prefers 24 °C or more, growth suffers below 10 °C) and SGA (plant after last frost, cool areas 4 weeks after). growMax 38 is a guess.
- Sweet potato, harvest: SGA 16 to 18 weeks in warm areas; NT 18 to 22 weeks. Set 120 days.
- Sweet potato, harvest.storage: SGA says store cool and dry up to 5 months; NT gives 13 to 16 °C at 85 to 95% humidity (commercial). Not the fridge.
- Sweet potato, neighbours: SGA lists carrot and radish among alternate hosts of sweet potato weevil; that seems doubtful (the weevil feeds on Ipomoea and relatives). Check before showing.
- Sweet potato, identity.names: alias "kumara" added; check whether "kumara" belongs to a specific variety in Australia.
- Garlic, start.methods: the schema has no "clove" or "bulb" method; used "division". Consider adding a "clove/bulb" start method.
- Garlic, climate.dayLength: set "intermediate" as a guess. Australian garlics range from short-day softnecks to long-day hardnecks; also garlic needs a cold spell to form cloves, which the schema can't express (chillHours is for fruit).
- Garlic, climate: sowMin 5 and growMax 28 are estimates. SGA planting windows: warm and temperate zones in late autumn to early winter, cool zones from early autumn.
- Garlic, yield: LSU gives 350 heads per 100 ft but no weight; set null. Need a bulb weight or kg/m² source.
- Garlic, space: SGA gives rows 10 to 15 cm apart but no in-row spacing; ABC's 15 to 20 cm and 5 cm depth are for elephant garlic. Used 12 x 15 cm and 3 cm depth.
- Spring onion, identity: species doubtful. Spring onions in Australia are sold as Allium fistulosum or young Allium cepa; NSW calls them "shallots". Check naming and aliases.
- Spring onion, safety.pets: ASPCA has an onion (Allium cepa) entry (toxic to dogs, cats, horses) but none for Allium fistulosum; applied the onion rating.
- Spring onion, space and site: SGA spacing figures are for bulb onions; spring onions "not usually thinned". 5 x 20 cm and pH are estimates.
- Spring onion, yield: LSU gives green shallots in bunches per 100 ft, no weight; set null.
- Silverbeet, harvest.daysToFirstPick: ABC says ready from 3 to 4 weeks (presumably from seedlings); set 35 from planting out. pickWeeks 26 is an estimate (an unread ABC snippet said up to 12 months per plant).
- Silverbeet, climate: humidTender true because SGA advises the cooler months in the tropics; estimate.
- Silverbeet, yield: not in the LSU table; null.
- All batch b, care.when: timing is by stage and interval only. Sowing windows from SGA (given by month per zone) were not copied; the engine works them out from climate.

### Kale, basil, coriander, parsley, mint, chives, garlic chives, perennial basil

- Perennial basil, identity: "perennial basil" means different plants in Australian nurseries. This record means the African blue type (Ocimum kilimandscharicum × O. basilicum). Daleys lists it only as "Ocimum sp."; ABC Gardening Australia's Compost Collective uses the name for O. gratissimum (tree basil); ABC Everyday mentions "perennial Greek basil". A search snippet says Herb Cottage sells a basilicum × kilimandscharicum cross as "perennial basil", but the page returned 429 every time and wasn't read. A person should decide which plant the app means, or split it into two records.
- Perennial basil, start/life: we couldn't confirm from a source that African blue basil is sterile (so cuttings only, no self-seeding); `punnet seed ok: false` and `selfSeeds: false` rest on that belief. Daleys has a customer saving seed from its plant, which suggests their plant may not be African blue.
- Perennial basil, space/site/climate/care: only one source (Daleys, a retailer). Spacing, spread, pot size, pH, sowMin 15, growMax 38, prune and renew timing are estimates.
- Perennial basil, safety: not on the ASPCA list (only O. basilicum, non-toxic to dogs and cats); pets set to unknown.
- Perennial basil, value: no retail price exists; the sweet-basil price is a stand-in.
- All batch c plants, yield: no sourced yield. The MSU yield chart (Table 4 PDF) is behind bot protection; the UVM yield PDF couldn't be parsed; UC ANR's yield table has no herbs or kale; Csortan 2020 gives only mixed-bed yields (its S4 table wasn't read). `yield: null` for all eight.
- All batch c plants, start: germination temperature, sowing depth and days to germinate are mostly unsourced (only kale emergence in about 5 days and parsley in under three weeks, both from ABC). The usual sources (Yates, Seed Collection, Gardenate) are cross-check only.
- All batch c plants, safety: chickens set to unknown; ASPCA doesn't cover poultry.
- All batch c plants, climate: sowMin and growMax for the five prototype herbs are kept from plants.ts; none of the sources read give monthly-mean thresholds, so they're still unsourced numbers.
- Coriander, climate: ABC (Planting Winter Herbs) says sow into soil below 20 °C, ideally about 10 °C, and SGA and ABC both say heat makes it bolt; growMax was 31 (from the prototype); lowered to 27 on 13 Dec 2026. The "below 20 °C, ideally about 10 °C" figure was traced only to Gardenate (cross-check only) in the 13 Dec check, so it isn't used.
- Coriander, neighbours: prototype's keep-apart "fennel" dropped (not in catalogue).
- Coriander, space: "punnet seed ok: false" is our reading of ABC's advice to sow direct because transplanting causes bolting; nurseries do sell seedlings.
- Basil, harvest: daysToFirstPick set to 30 (from planting out seedlings, the beginner method); the prototype's 40 looks like days from sowing.
- Basil, site: sunHoursMin 4 follows SGA's minimum for cool climates; full sun is still best.
- Basil, safety: ASPCA lists basil as non-toxic to dogs and cats but says nothing about horses; horses set to unknown.
- Parsley, safety: ASPCA lists parsley as toxic to dogs, cats and horses (furanocoumarins, photosensitisation) but only in large amounts; set to mild. A person should decide whether "toxic" is the safer label.
- Parsley, neighbours: the prototype's "carrot (same family, similar needs)" was dropped; being in the same family more likely means shared pests. Companions now come from SGA's parsley page (tomato, asparagus; lettuce as a keep-apart), all garden lore.
- Parsley, climate: SGA says flat-leaf parsley wants full sun and curly parsley about four hours; one record can't say both. Varieties aren't modelled.
- Mint, neighbours: the prototype's companion "cabbage" isn't in the catalogue; the same cabbage-white claim was moved to kale.
- Mint, care: the two-year repot interval came from an ABC search snippet ("divide and repot every couple of years"); the page itself wasn't read. ABC's Controlling Mint page gives no interval.
- Mint, safety: ASPCA lists Mentha as toxic to dogs, cats and horses (essential oils; vomiting and diarrhoea after large amounts); set to mild.
- Mint, identity: "Mentha spp." covers spearmint, peppermint and others; the app may want a default species (Mentha spicata is the common garden mint in ABC's examples).
- Chives, neighbours: the SGA chives page also names apple (said to prevent apple scab); added as a traditional companion.
- Chives, life: ABC says chives die back to the bulb at the end of autumn and reshoot in spring, so `deciduous: true`. In warm areas they may stay green all year.
- Garlic chives, safety: not on the ASPCA list. Every other Allium on it (chives, garlic) is toxic to dogs, cats and horses, so garlic chives are very likely toxic too, but pets are set to unknown as the brief requires. A person should consider marking them toxic.
- Garlic chives, neighbours: SGA calls garlic chives a companion for roses; roses aren't in the catalogue.
- Garlic chives, life: `deciduous: true` follows ABC's note for chives in general; in the subtropics garlic chives grow most of the year (ABC search snippet, page not read).
- Garlic chives, care: the self-seeding and weediness warning comes from search-result text and general knowledge; no page read in this session says it outright.
- Garlic chives, climate: sowMin 12 and growMax 36 are estimates; no source gives thresholds.
- Kale, safety: not on the ASPCA list (its "Roman kale" is a beet synonym); pets set to unknown. Brassicas fed in bulk are known to cause anaemia in livestock; this needs a source.
- Kale, climate: sowMin 7 and growMax 27 are our estimates from SGA and ABC cool-season advice (part shade in hot regions; bolts as spring warms); no published thresholds found.
- Kale, site: SGA gives pH 5.5–6.5; an ABC search result mentioned about 7. Set to 5.5–7; check it.
- Kale, life: SGA's edible perennials notes (search snippet, PDF not read) say careful harvesting stretches kale to two years; set to biennial [1, 2].
- Kale, start: ABC disagrees with itself on direct sowing (one episode says seed does poorly in beds; the plant finder says direct sowing is fine). Direct seed is marked ok but not beginner-friendly.
- Kale, identity: "Collards" added as an alias because ABC's plant finder lists them together; collards are a separate crop to most cooks, so check whether it belongs.
- Kale, space: spacing (45 × 60 cm), height and pot size are estimates; the ABC search results mentioned 50 cm for large varieties but that page wasn't read.
- Kale, value: no state-agency growing guide found (the WA DPIRD kale page returned 404; the Queensland brassica handbook is for commercial growers).

### Rosemary, thyme, oregano, sage, lemongrass, Vietnamese mint, lavender, warrigal greens

- All batch d plants, yield: no yield source found for any of these herbs or warrigal greens; `yield: null`.
- All batch d plants, climate: `sowMin`, `growMax` and `humidTender` for rosemary, thyme, oregano, sage, lemongrass, Vietnamese mint and warrigal greens are Claude's estimates (no source gives these thresholds); check against sowing calendars.
- All batch d plants, space: spacing, height/spread, root depth and smallest pot are mostly Claude's estimates; ABC pages rarely give sizes. Need an Australian source with spacings for herbs.
- All batch d plants, start: seed depth, germination temperature and germination days are Claude's estimates (no source read gave them).
- All batch d plants, safety: ASPCA covers dogs, cats and horses only; chickens are `unknown` throughout.
- All batch d plants, value: retail prices are rough estimates, not checked against a shop.
- Rosemary, identity: accepted name is now Salvia rosmarinus; ABC and ASPCA still use Rosmarinus officinalis. Confirm which name the app shows.
- Rosemary, site.ph: ABC says "slightly alkaline" and recommends dolomite; the 6.5–8 range is an estimate.
- Thyme, start: "light to germinate" for seed is general knowledge, not from a source read.
- Oregano, identity: ABC plant finder spells it "Oreganum vulgare"; ASPCA lists Greek oregano (Origanum vulgare hirtum). Record uses Origanum vulgare; decide whether Greek oregano is the default.
- Oregano, safety: ASPCA lists oregano as toxic to dogs, cats and horses (mild stomach upset); set as `toxic`. Check whether `mild` suits the app better.
- Oregano, neighbours: "said to help tomatoes" is lore with no source read.
- Sage, neighbours: "said to deter cabbage pests" (kale) is lore; SGA mentions sage as a pest-deterring companion but I only saw it in a search snippet, not a page I read.
- Sage, climate: Clemson says sage can be hard in humid coastal areas; humidTender set true on that basis only.
- Lemongrass, space/harvest: sizes, spacing and harvest stalk thickness come from a US (Florida) extension page; need an Australian source.
- Lemongrass, site.water: set `high` from UF/IFAS (likes moisture); ABC Gardening Australia notes it is tough and needs little fertiliser in another episode (not read in full). Check.
- Lemongrass, safety: ASPCA says toxic to dogs, cats and horses (horses rarely fatal); keep away from horse paddocks.
- Vietnamese mint, identity: ABC plant-finder entry wrongly gives "Polygonium odoratum" and Lamiaceae; ABC FAQ and herbs pages give Persicaria odorata, Polygonaceae (used).
- Vietnamese mint, safety: not on the ASPCA list; pet risk `unknown`.
- Vietnamese mint, site: sun hours (part sun, 3 h) and water are estimates; ABC says it suits boggy ground but gives no sun advice.
- Vietnamese mint, neighbours: no study or source for companions; practical only.
- Lavender, climate: prototype values kept (sowMin 10, growMax 38, frostTender false, humidTender true); no source read gives these thresholds.
- Lavender, identity: record is English lavender (L. angustifolia, as the prototype). French/Spanish types suit humid areas better (prototype note); topped lavender (L. stoechas) is a declared restricted weed in Victoria (seen in search results, not read in full); consider a warning in the app.
- Lavender, kitchen/value: kind is `flower` (prototype category) but foodGroup is `herbs` for its culinary flowers; retailAud null. Decide whether lavender counts as food in the family tick list.
- Lavender, safety: ASPCA lists L. angustifolia as toxic to dogs, cats and horses (linalool; nausea, vomiting).
- Warrigal greens, life.cycle: VRO archive says annual; it often persists as a short-lived perennial in frost-free areas. Set annual.
- Warrigal greens, safety: blanching time differs between sources (ANPSA 3–4 minutes; some recipes a few seconds). Record says about 3 minutes, discard water. SCU cites oxalate highest in young leaves (12%) vs older (1.5%), which runs against "pick young tips" advice; check how the app should phrase this.
- Warrigal greens, start: seed soaking and germination figures are general knowledge, not from a source read.
- Warrigal greens, safety: not on the ASPCA list; pets `unknown`. Oxalate may matter for pets and chickens too.
- Warrigal greens, identity: ANPSA and others note it is an agricultural weed in parts of Queensland; consider a note.
- Warrigal greens, neighbours: no companions or keep-aparts found in any source; left empty.

### Marigold, zinnia, sunflower, nasturtium, cosmos, rhubarb, asparagus, lemon myrtle, strawberry

- Rhubarb, climate: sowMin 5 and growMax 30 are our estimates (sources only say crowns go in over winter and it does best in cool climates); humidTender from SGA's note on fungal trouble in the subtropics.
- Rhubarb, harvest: daysToFirstPick, pickWeeks and keepsDays are estimates; the WA DPIRD rhubarb fact sheet (agric.wa.gov.au) returned 404, so no Australian harvest-season or yield figures.
- Rhubarb, kitchen: foodGroup set to "fruit" (cooked like fruit); could be "cooking veg".
- Rhubarb, safety: chickens unknown; ASPCA covers dogs, cats and horses only.
- Rhubarb, space: pot size and lifespan low end (8 years) are estimates; ABC says about 20 years.
- Rhubarb, neighbours: no companions sourced.
- Asparagus, climate: sowMin 8 and growMax 34 are estimates; soil above 10 °C for planting seen only on a retailer page.
- Asparagus, site: pH range not given by SGA or ABC; [6, 7.5] is an estimate.
- Asparagus, safety: ASPCA lists only Asparagus densiflorus (asparagus fern, toxic), not A. officinalis; berries on female plants unconfirmed either way.
- Asparagus, neighbours: parsley and tomato are garden lore with no source read this session.
- Asparagus, care: asparagus beetle and other Australian pests not covered by the sources read.
- Strawberry, climate: sowMin 8, growMax 30 are estimates. SGA says plant year round in all zones, which doesn't fit a single sowMin well; check against a planting calendar.
- Strawberry, care: bird netting isn't in SGA or ABC pages read; it's general knowledge. Two-spotted mite, slaters and fruit fly not covered.
- Strawberry, harvest: daysToFirstPick 100, pickWeeks 10, keepsDays are estimates.
- Strawberry, neighbours: potato and eggplant also share viruses per one retailer page (not cited); potato is in the catalogue but left out until sourced.
- Strawberry, safety: chickens unknown.
- Lemon myrtle, care: myrtle rust check is included but unsourced this session. Agriculture Victoria and NSW DPI myrtle rust pages refused the fetch (403); search snippets list Backhousia citriodora as a host. Needs a citable page.
- Lemon myrtle, space: squares 100 (3 m square) for a garden tree is our call; spread [2, 4] m isn't stated by any source.
- Lemon myrtle, life: lifespan [20, 50] years is an estimate.
- Lemon myrtle, climate: sowMin 14 and growMax 36 are estimates; ANBG notes survival to -8 °C under canopy once established.
- Lemon myrtle, harvest: pickWeeks, daysToFirstPick and keepsDays are estimates. Yield null: no source.
- Lemon myrtle, value: retail is a guess for a small packet of dried leaf; rarely sold fresh in supermarkets.
- Lemon myrtle, safety: Backhousia not on the ASPCA list; pets unknown.
- Lemon myrtle, site: SGA and ANBG disagree a little on light (ANBG: semi-shade); many growers use full sun. Set "part".
- Marigold, start: sow depth, germination temperature and days not found in a citable source.
- Marigold, neighbours: nematode suppression by French marigold has research behind it, but no study was read this session, so it's "traditional" for now.
- Marigold, safety: Tagetes isn't on the ASPCA list (only Calendula); pets unknown.
- Marigold, space: spacing, height and pH are prototype values or estimates.
- Zinnia, start: sow depth, germination temperature and days not found in a citable source.
- Zinnia, care: powdery mildew advice comes from the prototype, not a source read this session.
- Zinnia, space: spacing is an estimate.
- Sunflower, neighbours: corn not in catalogue (dropped from the prototype's companions).
- Sunflower, start: germination temperature and days not sourced; sowDepthMm 20 is our reading of "twice the seed's width".
- Sunflower, safety: ASPCA lists only Helianthus angustifolius (non-toxic); H. annuus not listed, so pets unknown.
- Nasturtium, neighbours: cabbage not in catalogue (dropped). An ABC episode uses nasturtium as a decoy near brassicas (kale is in the catalogue), seen only in a search snippet.
- Nasturtium, start: sow depth, germination temperature and days not sourced.
- Nasturtium, value: edible but retailAud left null; edible flowers are rarely sold in supermarkets.
- Cosmos, start: germination temperature and days not sourced.
- Cosmos, safety: not on the ASPCA list; pets unknown.
- Cosmos, identity: ABC News says C. bipinnatus is an emerging weed in some states (not named); check state weed lists.
- Marigold, zinnia, sunflower, nasturtium, cosmos, climate: prototype sowMin, growMax and frostTender kept unchanged; no source read gives these numbers.
- Marigold, zinnia, sunflower, nasturtium, cosmos, harvest: daysToFirstPick and pickWeeks kept from the prototype, unsourced.
- All batch e plants, yield: UVM figures are US commercial per-acre yields; home-garden yields need an Australian or per-bed source (Csortan 2020 supplement not checked). MSU chart PDF was blocked by bot protection.

### Lemon, lime, fig, mulberry, apple, feijoa, passionfruit

- All seven, yield: no home-garden per-tree yield source found; set to null. Qld DAF citrus summary gives orchard figures (about 9 kg a tree in year three, 150–180 kg for a mature tree in year ten) that could anchor lemon and lime once checked for backyard trees.
- All seven, harvest.daysToFirstPick: meaning for perennials (days from what, in the first cropping year?) is unclear; values are rough estimates (citrus 210–240, fig 150, mulberry 60, apple 150, feijoa 180, passionfruit 120).
- All seven, climate.sowMin and growMax: our estimates for the planting window, not from a published sowing calendar.
- All seven, safety.pets.chickens: ASPCA doesn't cover poultry; set to unknown.
- All seven, value.retailAud: Claude's rough estimates, not checked against shops.
- Lemon, lime, fig, apple, safety.pets: ASPCA says "toxic" for lemon, lime, Ficus sp. and apple; recorded lemon, lime and fig as "mild" (signs are gut and skin irritation) and apple as "toxic" (cyanogenic glycosides). The mapping from ASPCA's yes/no to our levels needs a rule.
- Source licences: ABC and ASPCA terms were read from search summaries only, not the terms pages themselves.
- Lemon, site.ph: sources say "slightly acidic" only; 5.5–7 is our estimate.
- Lemon, life.lifespanYears: 20–50 is an estimate; no source.
- Lemon, care (feed): ABC (feed three times a year) and SGA (late winter and late summer) differ; we used the two SGA timings.
- Lemon, care (repot every 3 years in pots): general practice, not sourced.
- Lemon, start (seed): need for fresh seed is general knowledge.
- Lemon, neighbours: nasturtium and garlic-chives are garden lore only; no study.
- Lime, identity: ASPCA's lime is Citrus aurantifolia (West Indian lime), not Tahitian lime (C. × latifolia); toxic principles assumed the same.
- Lime, tree.pollination: "self-fertile" not sourced (Tahitian lime is seedless and sets fruit without pollination, by general knowledge).
- Lime, climate.frostTender and site.frost: ABC says limes need frost-free sites; the WA DPIRD "Healthy citrus" page (seen only in a search summary) says Tahitian is more cold-tolerant than West Indian lime. Check.
- Lime, safety.children: lime juice sun rash (phytophotodermatitis) is general knowledge.
- Fig, safety.pets: ASPCA's entry is Ficus sp. (weeping fig, "also called fig"); Ficus carica isn't listed separately.
- Fig, space.pot: pot suitability and size not sourced.
- Fig, climate.humidTender: set false, but Qld DAF says coastal summer rain splits fruit and fig rust and anthracnose are coastal problems; consider true.
- Fig, harvest.keepsDays: Qld DAF gives 1–2 days at room temperature and about 8 days cool-stored at 4–6 °C; 1–7 is our home-fridge range.
- Mulberry, identity: black mulberry (Morus nigra) chosen as the species; dwarf black mulberry sold in Australia may be a different species or hybrid; white mulberry (M. alba) and Shahtoot (M. macroura) differ in size and chill.
- Mulberry, climate.chillHours: ABC says black mulberry is low-chill but gives no number; left out.
- Mulberry, site.ph, heat, wind, salt: not sourced.
- Mulberry, space.pot and lifespanYears: not sourced.
- Mulberry, start (hardwood cuttings in winter): from a search summary of the ABC "Soft and Hardwood Cuttings" page, not read in full; ABC News confirms cuttings planted straight in the ground.
- Mulberry, life.selfSeeds: set false; birds may spread seedlings (weediness of M. alba in some regions not checked).
- Apple, tree.yearsToFirstFruit: 2–5 is an estimate; only a nursery listing (not a citable source) gives 2–3 for dwarf trees, and Qld DAF gives 4–6 years to full yield.
- Apple, care (codling moth, fruit thinning): general knowledge; Agriculture Victoria codling moth page blocked.
- Apple, site.ph: not sourced.
- Apple, life.lifespanYears: Qld DAF gives a 10–20 year commercial productive life; backyard trees often live longer; 10–30 is our range.
- Apple, neighbours: chives and nasturtium are garden lore only.
- Apple, harvest.keepsDays: 14–60 days in a home fridge is an estimate.
- Feijoa, site.water: set "low" (drought tolerant) from a search summary of the ABC "Edible Hedges" page, which was not read in full.
- Feijoa, site.frost, wind, salt, ph: not sourced (ABC only says it grows from Tasmania to the subtropics).
- Feijoa, tree.pollination: "partial" is a guess from ABC's hand-pollination tip; self-fertility varies by variety (check).
- Feijoa, tree.yearsToFirstFruit: 2–4 for grafted trees is an estimate; ABC only says grafted trees crop sooner than seedlings (up to 10 years).
- Feijoa, climate.chillHours: one ABC page says about 100 hours below 7 °C for good fruit set; no range found.
- Feijoa, safety.pets: not on the ASPCA lists.
- Passionfruit, climate.frostTender: set true from general knowledge; no fetched page states frost tolerance.
- Passionfruit, start: ABC pages disagree; one prefers ungrafted vines because grafted ones sucker when stressed, another plants grafted. Grafted vines doing better in cool climates, and blue passionflower (P. caerulea) as the usual home rootstock, come from search summaries only.
- Passionfruit, safety.toxicParts: leaves and unripe fruit are often said to contain cyanogenic compounds; not sourced, so left empty. Passiflora isn't on the ASPCA lists.
- Passionfruit, life.lifespanYears: ABC gives 2–3 years (Darwin) and 6–7 years (elsewhere); 3–7 used.
- Passionfruit, site.ph and space.pot: not sourced.
- Passionfruit, pollination: black passionfruit is commonly self-fertile while Panama Red needs insects (ABC); no tree block holds this for a vine.

## Fruit tree details

Follow-up tasks (not D1): varieties, rootstocks and tree size, chill hours per variety, pollination groups and partners, ripening seasons.

- Lemon, varieties: Eureka, Lisbon and Meyer not added (no fetched source compared them); need chill (none), frost hardiness (Meyer said to be hardier), thorniness and ripening season per variety.
- Lemon, rootstocks: Flying Dragon (dwarfing, Citrus trifoliata) named by ABC; no other rootstocks, sizes or soil suitability captured.
- Lemon, pollination partners: none needed (self-fertile); not checked per variety.
- Lime, varieties: Tahitian (main), West Indian, makrut (for leaves), finger lime and Splitzer named by ABC; need size, frost tolerance and ripening per variety. Tahitian bears mid autumn to mid winter per ABC.
- Lime, rootstocks: not found.
- Fig, varieties: Black Genoa, Brown Turkey, Preston Prolific, White Adriatic and Cape White described by Qld DAF (breba crop or not, splitting, ripening); also Blue Province, Conandria, Excel, Green and White Ischia, Tena, Flanders named. Not entered as varieties; need size and chill (none needed) per variety and early/mid/late ripening.
- Fig, rootstocks: none (figs are grown on their own roots from cuttings).
- Mulberry, varieties: dwarf black, black (M. nigra), Shahtoot (grafted, longer shelf life); white mulberry not covered; need size, chill and ripening per variety.
- Mulberry, rootstocks: not found for grafted types.
- Apple, varieties and chill: Qld DAF table gives Dorsett Golden about 100 h, Anna 300–400, Granny Smith 400, Gordon 300–500, Pink Lady 400–500, Fuji 400–500, Gala 500, Crispin 500, Golden Delicious 600–700, Gravenstein, Braeburn and Newton 700, Red Delicious 800–900, Honeycrisp 800–1000. Tropic Sweet named as low-chill in nursery listings only. Chill figures conflict between sources (some give Anna 250–300 or 600–700).
- Apple, pollination partners: BeeAware says most apples need another variety flowering at the same time; Anna, Dorsett Golden and Tropic Sweet are commonly paired (University of Florida, not fetched); crab apples as pollinisers not covered by a fetched source. Need pollination groups.
- Apple, rootstocks: ABC mentions dwarf and miniature rootstocks without naming them (e.g. M26, MM106 not sourced); need size per rootstock.
- Apple, ripening: early/mid/late per variety not captured; Qld DAF gives Gala as earliest on the Granite Belt.
- Apple, low chill for warm areas: in the dwarfOrPot note; the planner should pick varieties by the postcode's chill once varieties are in the record.
- Feijoa, varieties: Mammoth (late), White Goose (early), Nazemetz (long shelf life), Apollo (late), Duffy (Australian) named by ABC; need self-fertility and partners per variety.
- Feijoa, rootstocks: not found.
- Agave attenuata · look: flowers once (an arching spike after many years) and the rosette then dies; `look.flowers` lists spring/summer every year, so the planner would show it flowering yearly. Needs a 'flowers once, after N years' field.
- Canna (bronze, red dark) and elephant ears · life: `deciduous` is false, but these die down to the ground in cool or frosty winters (Melbourne) and reshoot in spring; evergreen only in warm climates. Needs a climate-dependent winter dormancy field (e.g. `life.diesDown: 'cold winters'`). The garden bed planner shows them leafy all winter until then.
- All perennials · life: no field says whether a deciduous plant dies down to the ground (chives, asparagus, rhubarb) or stands bare (fig, apple). The planner infers it from `look.form` and kind; a `life.herbaceous` flag would make it a fact with a source.
- seaside-daisy (safety/notes): Erigeron karvinskianus is a listed environmental weed in parts of Australia; check a state weed list (Victoria) and warn in the record if so.
- japanese-maple, loropetalum (space): species-level sizes (4-8 m maple, 2.5-4 m loropetalum); most plants sold are smaller cultivars. Add cultivar records or a "kept at" size.
- daylily (look.flowers): genus record; cultivar colours and heights vary widely (20 cm to 1.5 m).
- lilly-pilly (look.fruitDisplay, problems): fruit season and psyllid resistance are Claude's estimates; Syzygium australe cultivars differ in psyllid resistance.
- 14 Dec ornamentals batch 2 (hydrangea, catmint, seaside daisy, lamb's ears, Japanese windflower, daylily, Japanese maple, loropetalum, tussock-grass, coneflower, lilly pilly, Magnolia 'Little Gem') have no look.photo yet: Commons was unreachable from the session that drafted them.
- Frost in Melbourne for batch 2 relies on UK RHS hardiness ratings (H4-H7) or Plant Selector+ (SA); not checked against a Victorian source.
- 139 edible plants on data/illustration-list.json have no catalogue record yet (tier 1 missing: peas, English spinach, blueberry, cherry tomato (variety of tomato?), mandarin, orange, rocket, avocado, raspberry, bok choy, leek, celery, watermelon, dill, mango, banana, peach). Their art can be made now; records come later, with the same ids.
- cranberry (data/illustration-list.json, "Native cranberry"): the species isn't pinned down (Astroloma humifusum? Leptomeria?); decide before its record or a retake of its picture.
- **Mushrooms (illustration list tier 6):** fungi, not plants. The catalogue has no way to describe them yet (grown from kits, logs or wood-chip beds, by temperature and humidity rather than the postcode's planting windows). Needs a schema decision (an ADR) before any record.
- **Keeping time by variety (all storage crops):** Even it out can't suggest a long-keeping variety (pumpkin 'Queensland Blue' vs butternut, brown onions vs red, keeping apples): records have no per-variety keeping data. Needs a schema field and sources.
- **carrot (yield, space.perSquare):** 16 a 30 cm square at 0.1 kg each is about 18 kg/m² a crop, well above typical home-garden figures (a few kg/m²). Planning and the forecast now both use the plants in a patch, so this figure drives how many carrots are planned: check it (and beetroot's 9 at 0.12 kg, radish's 16 at 0.02 kg) against a source. _Changed 19 Dec 2026: carrot, beetroot and radish yields are now per m² of row (carrot 3.3 to 10, beetroot 2.9 to 8.3, radish 1 to 3 kg/m²), from the same Louisiana per-row source, not per plant times the patch count. Still above measured home-garden figures (about 1 to 3 kg/m² for carrots in UK and US studies), so still to check against an Australian source._
- **Planner research, 19 Dec 2026** (`docs/research/feeding-a-family-knowledge-base.md`, `docs/PLANNER-MODEL.md`):
- All food plants · yield: no measured Australian yield per crop exists in a source we may use. The Edible Gardens (Csortan et al. 2020) per-crop table is unread and its dataset is non-commercial: ask the authors.
- All food plants · yield basis: 33 of 71 food plants have a yield, on two bases (per m² per crop, per plant). The planner needs one basis, low/typical/high, for every food plant.
- Herbs · yield: no home-garden yield per plant found anywhere; only misaligned commercial figures.
- All food plants · value.retailAud: prices found (weeklyshop.au, ShopBack) are third-party trackers of Sydney stores in one month; need a usable source and a seasonal figure. Alana wants real prices before launch.
- Vegetables priced by the kg (tomato, zucchini, capsicum, cucumber, carrot and most others) · unit weight (ADR 0016): no "each" weight, so the foods question asks them in kg. A weight for one tomato, zucchini or carrot would let people answer in the unit they shop in.
- broccoli, cabbage, sweet-corn, nasturtium, lavender · value.retailAud: no price unit at all.
- cherry-tomato, chilli, lavender, prostrate-rosemary · consumption baseline: in a food group but with no baseline, so they are never estimated and show no estimate in the foods question.
- All food plants · harvest: no field for days in a seedling tray, so days in the bed can't be told from days to maturity; `successionWeeks` is filled for 2 of 71 and the intervals found are from a US seed company (Johnny's).
- Climbers and sprawlers · space: no footprint field for a trellised plant or a pumpkin run over a path; spacing² overcharges them.
- All food plants · site: sun thresholds (fruiting 6 h, roots 4 h, leaves 3 h) are sourced, but no source gives a yield penalty for part shade.
- Temperate postcodes · hungry-gap crops and tropical postcodes · wet-season crops: lists come from search summaries; the NT Government vegetable manual and Gardening Australia columns need reading by a person.
- Fruit trees · yield: no sourced Australian yield per tree for citrus or dwarf trees; years-to-bearing figures found are from Maine.
- garlic and other crops that are hard in warm climates · beginner: difficulty is one score per plant; it needs to vary with climate.
- All food plants · nutrition: no field or source yet. FSANZ's food composition database (Release 3) is usable commercially with credit, but which Creative Commons version applies (3.0 Australia or 4.0) is unconfirmed. No vegetable sub-group tag (green and brassica, orange, legumes, starchy, other) on any plant.
- All sowings · crop-failure allowance (10%, 20% for a first-year gardener) in the planner model is assumed, with no source.
- Choosing for the space (`src/domain/choose.ts`) · assumed figures with no source: plans fill at most 80% of the growing area in a season; pots cover half a pot garden's floor; sowings lost 10% (20% for a first-year gardener); the first quarter of a food's need counts half as much again; the goals weigh money to food 0.8 to 0.2 (save the most money), 0.2 to 0.8 (grow the most food) and 0.5 each (a balance); a food with no price is taken as A$6 a kg.
- lettuce · yield: at 2.7 kg/m² and four to a 30 cm square, a lettuce comes to about 60 g, so a family that eats two a week is given 23 patches; the figure is a commercial leaf-lettuce yield per acre, not heads. tomato · yield: 6.8 kg a plant (staked, New York) is at the top of home-garden figures (1 to 3 kg typical, 5 to 7 well grown); potato 0.9 kg a plant at 25 × 50 cm is 7 kg/m² against about 2.6 measured. All per-plant figures from row culture need the same check carrot got.
- Cheap foods last (`CHEAP_AUD`, A$5 a kg, in `src/domain/choose.ts`) · assumed threshold: for "save the most money" it puts potato, onion, carrot, pumpkin, beetroot, sweet potato, rockmelon and watermelon after everything dearer. On three beds for four people (emulator, 19 Dec): money about 16% of vegetables and A$550 a year; a balance 17% and A$510; most food 19% and A$430.
- cabbage, broccoli, sweet-corn · value.retailAud: no price, so they are weighed at the fallback A$6 a kg.
- Feed my family · coverage: the "high" share of vegetables covered can come out below the "typical" one (17% typical, 16% high, two beds); the bands aren't ordered. Not looked into.
- Feed my family · supply (fixed 19 Dec 2026, `src/domain/family.ts`): an annual's one harvest was added three times to the year's supply. Any yield that was tuned by eye against the chart before this date may have been set too low to compensate; check tomato, zucchini and cucumber against their sources again.
- Growing summary after the fix (four people, Melbourne, drafts): three beds (8.6 m²) cover about 10% of vegetables for "save the most money", 18% for a balance, 19% for "most food"; twelve beds (35 m²) about 26 to 30%. Harvest comes to 3.6 to 9 kg/m² a year, at or above the top of measured home gardens (2.6 to 5.9 kg/m²), so yields are still generous.
- All per-plant yields from row culture (tomato 6.8 kg, potato 0.9 kg at 25 × 50 cm, cabbage, capsicum) · checked 19 Dec 2026 for the carrot-style double count: none has it (no close-sown patch holds a per-plant figure now). They are still US figures at the high end and need an Australian source.
- Growing summary · what limits a garden (corrected 19 Dec 2026; an earlier line here blamed storage): on 6 and 12 beds for four people the chosen plants fill the space (80% of the beds in the fullest season) and almost nothing is spare, so keeping food every way gives the same cover. It is space, and the yields, that limit it.
- Growing summary · the year it shows starts today: a crop planted next spring whose picking starts after the 52 weeks isn't counted (tomatoes planned in mid-December show one lot of three plants, about 20 kg, where the chooser expects two lots, 32 kg). Cover therefore depends on the date it's looked at. Needs a steady-state year, or the chooser counting only what lands inside the year.
- ~~Pot gardens · sun: a pot garden has no sun estimate of its own~~ Fixed 19 Dec 2026: pot gardens get the sun map's estimate like a bed, and the plan checks it. Still open: the estimate is the average over the whole space; on a balcony against a wall the pots on the shady side get less, and walls and railings only count if they're drawn.
- Growing summary · an ordinary year: tried on 19 Dec by counting next season's harvest on this year's weeks; it double-counted (this December's late lot plus next spring's: 13 kg/m²) and was backed out. The summary still shows the twelve months from today.
- Little and often (`sowLittleAndOften` in `src/domain/summary.ts`) · which crops: taken from `kitchen.job` (daily or standing), itself a PlantKeeper assumption; gluts picked for six weeks or less (beans, peas, broccoli, cauliflower, melons) are sown in turns too; zucchini and cucumber crop for longer and still go in together, though the knowledge base suggests a second sowing a month later for them. The six weeks is an assumption.
- Little and often · interval: crop length ÷ how many grow at once, not a sourced interval (the knowledge base's seed-company intervals are 7 to 21 days for these crops; ours come to about 2 to 3 weeks for lettuce). `harvest.successionWeeks` is still filled for 2 plants only.
- lettuce · count: with four or five patches growing at once the plan gives about 4 kg a year where a family of four eats 11 kg; the chooser stops there because of how much can be eaten while it's picked. Worth a look once lettuce's yield is checked.
- Time a week (`MINUTES_PER_M2_WEEK`, 3.5, in `src/domain/choose.ts`): the average from one South Australian study of 34 gardens; small gardens there took about twice as long per m², and the Sydney study about 7 minutes a m² a week. One figure for every crop; no per-crop effort data exists (`care.minutesPerM2Week` in the planner model isn't filled).
- Storage, More Than Farmers (knowledge base Part F): curing times (onion four weeks, sweet potato three to four), "onions make potatoes sprout", carbon dioxide in a sealed store, and nine months for onions are the channel's own claims from a cold-winter climate. None is in a plant record; each needs a postharvest or food-safety source before the app says it.
- onion, potato · harvest.stores: no "keep apart from" field, and no "eat first" flag for poor-keeping varieties (rules R45, R46).
- dry beans, dent corn, popcorn · catalogue: not in the catalogue as storage crops (only fresh beans and sweet corn); they are the keepers that suit a house with no cool store.
- Why a plant is chosen (`src/domain/choose.ts`) · assumed thresholds: dear from A$12 a kg, quick from three crops a year, "a lot" from 20 kg a year.
- How a food keeps (`src/domain/keeping.ts`) · the order of work (ground, shelf, fridge, dry, freeze, pickle, bottle) is from one YouTube channel's practice (knowledge base Part F), and "keeps as it is" is set at 8 weeks on a shelf; both assumed. The times shown come from each record's draft storage facts, which are mostly cold-climate US figures (see the pantry storage line above).
- lettuce and other leaves · harvest.stores: no fridge store recorded, so the summary can only say "best picked as you need it"; a week in the crisper would be truer.
- thyme, oregano, sage, mint, dill, parsley, coriander, chives · harvest.preserves: no drying (or freezing) recorded, though these are the herbs people dry; only basil has a way to keep. So the summary can't say how they keep.
- Store jobs (`src/domain/care.ts`, R44) · how often to look over the store: every 21 days is our reading of "every few weeks", not a sourced interval.
- onion · harvest.stores.cureDays: 14 days, where the knowledge base (R44) says about four weeks; one of them needs checking against a source.
- sweet-potato · harvest.stores.cureDays: 7 days; R44 notes three to four. Check which the record's source means (sweet potato is often cured warm for about a week, then stored).
- pumpkin · harvest.stores.cureDays: none recorded, though pumpkins are commonly left to harden in the sun before storing; so no "cure" job is given for them yet.
- potato · harvest.stores.keepsWeeks: 2 to 4 weeks at 8 °C looks short for a cool, dark store (cold-climate figures are months); store jobs for potatoes stop early because of it.
