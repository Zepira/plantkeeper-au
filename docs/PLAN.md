# PlantKeeper: plan and redesign

_Drafted 12 Dec 2026 from Alana's brief. Working name "PlantKeeper". Records what's decided and what's open. Research behind it: `research/plantkeeper-planta-yield-nutrition.md` (Planta, yields, family needs) and `research/plantkeeper-data-options.md` (climate data, the Garden Planner teardown, the prototype). Repo: Zepira/plantkeeper-au (web-first Expo prototype, deployed to Firebase `plantkeeper-67879`)._

_In this repo those research docs are `docs/research/planta-yield-nutrition.md` and `docs/research/data-options.md`; `plantkeeper/…` paths are files in `docs/`. Source of truth: the Zepira Labs Claude project._

## 1. What it is

**An app that teaches beginners to grow their own food in Australia, and plans the year so the garden actually feeds the household.**

Three jobs, in order:
1. **Help me grow:** what to do today, how to do it, and why. Planta's care reminders and guides, for vegetables, herbs and fruit instead of houseplants.
2. **Plan my garden:** my real beds, pots and plots, drawn to scale and arranged by drag and drop; what goes where and when, for my postcode.
3. **Feed my family:** how much to grow, of what, to cover a share of the household's vegetables (and later meals), with honest yield estimates.

**Who for:** beginners first, without making experienced growers wade through basics. Australian, metric, local seasons and pests.

**Not (for now):** planning ornamentals, and lawn care; commercial growing; meal planning (future, §8).

_Caring for the whole garden (ADR 0017, 19 Dec 2026): PlantKeeper now also cares for the ornamentals, natives and fruit people already have (jobs such as pruning, deadheading, cutting back and taking cuttings, and care at a glance), on the phone first. It still plans only food. Steps: `docs/GARDEN-CARE-PLAN.md`._

_Shared catalogue (ADR 0008, 13 Dec 2026): PlantKeeper still doesn't plan ornamentals, but its plant catalogue now also holds them, with an optional `look` group, for Alana's sister app, a 3D garden bed planner that reads the built catalogue._

## 2. Decisions so far

| Topic | Decision |
|---|---|
| Market | Australia first. Climate per postcode (SILO normals, built), not zones. |
| Platform | Expo + React Native, **web first** (as now), then iOS and Android from the same code. |
| Backend | Firebase project `plantkeeper-67879` (Blaze since 14 Dec 2026, ADR 0011): Auth (Google, email link), Firestore and Cloud Storage (plan images), shared with the 2024 app's collections but separate paths. Climate as static files on Hosting. Esri ArcGIS free tier for the aerial photo and address search (ADR 0012). |
| Reference model | The Garden Planner artifact for look and planning logic; Planta for the care/teaching loop. |
| Yield | Our own per-crop table compiled from extension and citizen-science sources, with a beginner multiplier, calibrated by users' harvest logs (research §2). |
| Family target | **Serves of vegetables and fruit** (Australian Dietary Guidelines), not calories, as the headline (research §3). |
| Tooling | Further code work happens in Claude Code. This doc and `docs/PLAN.md` in the repo are its brief. |

## 3. Redesign: what changes from the prototype

The prototype is one garden, one bed, plants auto-packed in blocks, one planting per crop. The new brief needs:

| Prototype | Becomes |
|---|---|
| One garden of one kind and size (from a list) | **Gardens** (e.g. "Home", "Mum's place") containing many **areas**: raised beds, in-ground plots, pots, window boxes, grow bags, trellis/vertical, fruit trees. Each with **exact dimensions** (cm), shape (rectangle, circle, L later), depth, sun hours, position and rotation. |
| Bed drawn in a card | **Garden map:** a zoomable canvas of the whole yard, drawn to scale. Drag areas around, resize with handles, rotate, snap to 10 cm, north arrow. Add paths, fences, house wall and trees as context shapes. |
| Plants auto-packed as treemap blocks | **Area editor:** drag individual plants (or "patches" of small plants like carrots) into the bed. Each shows its spacing circle; overlaps, bad neighbours and shading are flagged live. **Auto-arrange** (today's algorithm, with the south-edge rule) stays as a button and a starting point. Pins keep hand-placed plants fixed. |
| One planting per crop per year | **Plantings** with dates: sow, plant out, harvest window, removed. The same spot can hold lettuce in autumn and tomatoes in spring (**succession**). The map has a date scrubber (kept from the original). Crop-family history per spot gives **rotation** advice. |
| Plant list + year chart | Kept, plus a **Today** tab of tasks and a **Learn** tab. |
| No accounts needed | Accounts needed for multiple gardens and sync. A signed-out trial keeps one garden on the device. |

### Navigation (phone; the web gets the same with a sidebar)

1. **Today:** tasks due (sow, plant out, water, feed, harvest, pull out), each with "how" and a tick; weather nudges later; "what's ready to pick"; streaks without guilt.
2. **Garden:** the map (all areas) → tap an area → area editor (plants, dates, scrubber) → tap a plant → planting detail (journal, photos, harvest log).
3. **Plan:** the year: what to plant when (current year chart), the **feed-the-family** view (need vs forecast per week), and a seed and seedling shopping list.
4. **Learn:** a beginner course (soil, sun, watering, sowing, pests), crop guides, and task how-tos with diagrams. Each Today task links here.
5. **Me:** household, garden settings, notifications, account, sharing (Care Share for households).

### Key screens to design (Claude Design brief next)

1. Onboarding: postcode → "what do you have?" (quick add: bed, pots, balcony) → experience level → goals (learn / save money / feed family).
2. Garden map: canvas with areas; add-area sheet (type, size in cm, sun); drag, resize, rotate; empty state.
3. Area editor: drag plants from a tray; spacing circles; warnings; auto-arrange; date scrubber; pots shown as a row of circles with their own sizes.
   - **Plant your beds** (added 13 Dec 2026, after a survey of other planners): on the garden map, the plan's plants sit in a tray with how many are in a bed so far, garden-wide. Picking one up colours every bed green, amber or grey with a short reason (sun by season, room, timing, rotation, neighbours); tap or drag it onto a bed to put it in without moving what's there; Fill my beds shares out the rest; a date stepper treats a bed as free once its last crop is finished. The bed editor stays for fine placement (`src/domain/placing.ts`, `src/ui/GardenMap.tsx`).
4. Plant detail / crop guide (as in the original's expanded row, larger).
5. Today: task list, task detail with steps, done and snooze.
6. Plan → Year (as now) and Plan → Feed my family (household, target, forecast chart, suggestions).
7. Harvest logging: quick "+ 450 g" entry from Today or the plant.
8. Learn home and lesson.

The original's visual language stays: paper ground, white cards, Newsreader headings, plant colour tiles, the sage map ground.

## 4. Data model (Firestore, per user)

```
users/{uid}
  plans/main                      ← today's prototype doc; migrated into gardens/ in M1
  gardens/{gardenId}              name, postcode, climate cache key, north bearing, units
    areas/{areaId}                kind (bed|plot|pot|box|bag|vertical|tree), shape, widthCm, lengthCm|diameterCm,
                                  depthCm, x, y, rotation (cm on the garden map), sunHours, notes
    plantings/{plantingId}        areaId, plantId, varietyId?, count, layout: [{x, y, pinned}] or patch {x, y, w, h},
                                  sowOn, plantOutOn, expectedPick [from, to], removedOn, status
    tasks/{taskId}                generated + custom; plantingId?, kind, due, doneOn, snoozedTo
    journal/{entryId}             plantingId?, date, text, photoPaths[], kind (note|harvest|problem)
    harvests/{harvestId}          plantingId, date, grams            (or a journal kind; decide in M5)
  household/{memberId}            name?, birthYear or ageBand, sex (optional, for guideline serves), appetite 0.5–1.5,
                                  dislikes[]
  plants/{plantId}                the user's own plants (rare varieties, gaps), same schema; private to them
  (plan doc)                      welcome answers (editable in Settings → About us), foods eaten with amounts,
                                  prices they usually pay (AUD), preserving habits
plantCatalogue/{plantId}          the plant table (+ yield block, + guide ids), public read
guides/{guideId}                  Learn content (markdown + images), public read
```

- Positions in **centimetres** on the garden map; areas own their plants' coordinates (relative to the area), so moving a bed moves its plants.
- Keep `src/domain` pure: layout maths, spacing and overlap checks, task generation, yield forecasting and the family target are all tested functions with no Firebase.
- **Photos** need Firebase Storage, which needs the Blaze plan (+ A$5 budget alert, studio rule). The project moved to Blaze on 14 Dec 2026 for plan images on the garden map (ADR 0011); journal photos can use the same bucket.

## 5. Garden map and drag and drop: how to build it

- **Library:** `react-native-gesture-handler` + `react-native-reanimated` (both work on web) with `react-native-svg` for drawing. Already the studio's choice for drag (LEARNINGS L-B7). Avoid Skia on web (large WASM download).
- **Interactions:** pan and zoom the canvas (two fingers / wheel), drag areas, corner handles to resize, a rotate handle, long-press for a menu, snap to a 10 cm grid and to other areas' edges. Keyboard nudge on web. Undo/redo stack (keeps beginners brave).
- **Precision:** tap an area → a size sheet with exact cm fields (drag for rough, type for exact).
- **Plants in an area:** drag from a tray; dropping shows the spacing circle and turns red on overlap; small crops become a "patch" rectangle with a plants-per-square count; "Auto-arrange" fills empty space using today's algorithm (companions, south-edge tall plants), skipping pinned plants.
- **Pots:** each pot is an area with its own diameter; a "pot group" is a convenience for adding several at once.
- **Performance:** one SVG per area; only the dragged item re-renders during a drag (Reanimated shared values).

## 6. Yield and feed-the-family engine

```
forecast(planting) = Σ weeks in pick window × weeklyYield(plant) × count × seasonFit × skillMultiplier(user, plant)
                     (or perM2 × area for one-shot crops)
need(household)    = consumption model (plantkeeper/CONSUMPTION-MODEL.md): national per-food baselines (ABS) × person
                     scaling (ADG serves by age band) × how we eat × ticked foods with amounts × preserving → per week
coverage(week)     = forecast kg that week ÷ need kg that week
```

- **Plan → Feed my family:** a weekly chart of need (line) vs forecast harvest (stacked by crop), a headline "your garden covers 12% of your vegetables this year", and suggestions ranked by "most kilograms per square metre in the gaps", e.g. "Add 2 m² of silverbeet in March to cover your winter greens".
- **Honesty rules:** always show a low–high range; beginners default to "low"; never promise self-sufficiency; say why ("most families would need 100–200 m²").
- **Calibration:** harvest logs → per-user, per-crop multiplier (Bayesian-style shrinkage toward the table until there's data).
- Serves table and energy tables live in data, versioned (the dietary guidelines change in 2027).

## 6a. Getting layout and dates right

In the original artifact, the auto-layout and dates come from thin plant data, and then Claude finds problems in them that the data could not express: lavender from seed picked in year one, tall plants shading short ones, thirsty plants next to dry-lovers, an empty gap after a one-off harvest. Claude's fix for the shading ("put sunflowers on the north side") is itself wrong in Australia. PlantKeeper puts that knowledge into data and rules, so the app gets the plan right in the first place, and the answers are the same every time and can be tested.

**1. Richer plant records** (each field sourced, `verified` per record):
- `life`: annual | biennial | perennial; `firstPickYear` (lavender, asparagus, rhubarb, fruit trees: 2+).
- `startMethods`: per method (seed direct, seed in punnets, seedling, crown/tuber/cutting) with `ok`, `notes` (e.g. lavender seed needs cold stratification; buy seedlings). Onboarding defaults beginners to the most reliable method.
- `spacingCm` (in-row, between rows), `spreadCm`, `heightCm`, `rootDepthCm` (pot depth check), `water`: low | medium | high, `pick`: once | continuous | cut-and-come-again, `pickWeeks`.

**2. Plan checks**, a pure `checkPlan(garden, climate, date)` in `src/domain` that returns issues with a severity (error, warning, tip), a plain-English reason and a fix. Same rules for auto-arranged and hand-arranged plans; shown live in the area editor and as a "Plan health" list.
- Space: overlaps and crowding from spacing and spread; pot too small or shallow for root depth.
- Sun and shade: shading from height and bed orientation, **using the hemisphere** (in Australia the sun is to the north, so tall plants go on the south side); area sun hours vs the plant's needs.
- Water: mixed water needs in one area (warning; suggests regrouping).
- Neighbours: companion conflicts across touching plants.
- Timing: start outside the postcode's window; transplant with frost risk above the threshold; harvest running past the growing window (heat, frost, humidity); first-year picks of perennials; start method not suited (e.g. lavender from seed).
- Gaps: space empty for more than about 6 weeks in a good growing season after a one-off harvest → suggest a succession crop.
- Rotation: the same family in the same spot within 3 years (once history exists).

**3. Auto-arrange works to the same rules**: it places plants by height (tall on the shady side), groups them by water need, then companions, and must produce **zero errors** from `checkPlan`. That is a test: thousands of random gardens (property-based tests, `fast-check`) run through auto-arrange then `checkPlan`.

**4. Dates checked against independent sources.** A reference calendar test (`__tests__/reference-calendar.test.ts`): for about 10 reference postcodes (one per climate type plus Alice Springs, Perth, Lismore, Hobart, Darwin) and every catalogue plant, the expected sowing months from state agriculture departments, Gardening Australia and seed-packet zones (facts only, our own table, sources cited). The engine must agree within ±2 weeks, or the record is marked for review. Plus invariants: harvest always falls inside the growing window; no frost-tender transplant before the median last frost; perennials never show a first-year pick.

**5. Claude reviews, it does not decide.** Claude is not part of the runtime logic. Offline, a review script feeds sample plans to Claude. Any real problem it finds that `checkPlan` missed becomes a new rule plus a test, and a person checks it first. This is how the rules grow; plant records follow the same "Claude drafts, person verifies" rule. In the app, the optional Ask feature only explains `checkPlan`'s findings and the reasons behind them.

**6. Honest uncertainty in the UI**: unverified records are labelled, dates are shown as a window ("sow mid-Oct to early Nov"), yields as ranges, and harvest logs and user feedback ("this was wrong for me") feed back into review.

## 7. Learning content

- **Beginner course** (10–12 short lessons): choosing a spot, soil and compost, what to grow first, sowing vs seedlings, watering, feeding, mulch, pests the friendly way, harvesting, saving seed.
- **Crop guides** for every catalogue plant: when (from the climate engine), how to sow, care, problems, harvest, store and cook (links to the future meal planner).
- **Task how-tos** with simple diagrams, each linked from Today. (M4 shipped them as text; four have simple drawings since 13 Dec 2026, more are logged in `docs/DATA-GAPS.md`.)
- **Sources and voice:** written in-house in plain Australian English, checked against state agriculture departments and Gardening Australia fact sheets (facts only, our own words). Claude can draft; a person checks before publishing (same rule as plant data).

## 8. Later

- **Meal plan** from what's ripening this week (recipes tagged by crop; "you'll have 2 kg of zucchini next week").
- **Too many apricots?** Preserving ideas for each surplus food: jams, chutneys, sauces, drying, freezing, pickling, with simple recipes and how long they keep. Preserves feed back into the consumption model.
- **Share the surplus:** gardening is seasonal and works best shared. Offer a glut to friends, family and neighbours, ask for what you're missing, and see swaps nearby (privacy-first; household groups first, a neighbourhood board later).
- **Expense tracker:** log seeds, seedlings, soil, tools and water; compare costs with the value of what you harvested, using the prices you usually pay (entered in D1) or our rough bands.
- **Suggest a plant:** users submit their own plants to a review queue to fill catalogue gaps.
- **Fruit tree details:** varieties, rootstocks and tree size, chill hours per variety, pollination partners, ripening seasons.
- **Dr PlantKeeper:** photo diagnosis with Claude (server needed).
- **Weather-aware tasks** (heatwave: water and shade; frost tonight: cover). Weather source to choose (BOM has no free commercial API; check Open-Meteo's commercial terms).
- **Varieties** (cherry vs beefsteak) with different yields and timings.
- **Community yields:** opt-in, anonymised harvest data by zone.

## 9. Studio defaults this departs from (each needs an ADR)

1. **Shared, synced user data and accounts**, beyond `ownUserTree()` (same as Feed Shed).
2. **Monetisation.** The studio model is a 30-day trial then a one-off purchase under A$10. This app has ongoing costs (Firestore, Storage for photos, later AI diagnosis) and ongoing content. Options: (a) one-off unlock for planning + an optional small subscription for photo journal and diagnosis (studio rule: never lock existing features); (b) one-off unlock, Spark-plan limits, no photos at launch; (c) subscription like Planta (A$35–50/yr). **Decision needed.**
3. **Web as a first-class target** (same as Feed Shed).
4. **Decided 12 Dec 2026: separate repo** (`plantkeeper-au`), because the app differs a lot from the studio's small apps. It follows the studio's LEARNINGS and conventions where they apply (`docs/STUDIO-LEARNINGS.md`, D1 step 0) and sends generic lessons back to the studio. Revisit joining the monorepo before the native apps (M7).
5. **Firebase project shared with the 2024 app's data** (separate collections; rules merged by hand).

## 10. Milestones

| | Milestone | Done when |
|---|---|---|
| M0 | Prototype (done 11–12 Dec 2026) | Postcode climate, planting windows, auto-laid bed, sign-in, save. |
| D1 | Plant database foundation and welcome (`plantkeeper/D1-PROMPT.md`) | Schema v2 (care tasks such as prune, deadhead and repot; permaculture roles; evidence levels; safety; kitchen tags; per-field sources), about 40 draft plants incl. perennial herbs, fruit trees and bush food, data checks and coverage report, care-task engine, plant-level checks, chill hours, reference calendar test, skippable welcome questionnaire, Start here recommendations and beginner tips. |
| M1 | Gardens and areas | Several gardens; areas of any kind with exact sizes; pots of different sizes; garden map with drag, resize, rotate and snap; migrate `plans/main`. |
| M2 | Plants in areas | Drag plants into an area with spacing and warnings; patches; auto-arrange with pins; plantings with dates; date scrubber; succession in one spot. Richer plant records, `checkPlan` (§6a) with property tests, and the reference calendar test. |
| M3 | Today and journal | Task generation from plantings and climate; tick and snooze; text journal; push notifications on native (web: email digest or none). |
| M4 | Learn | Beginner course and crop guides for all catalogue plants; task how-tos linked from Today. |
| M5 | Harvest log and yields | Per-crop yield table (verified); forecasts with ranges; quick harvest entry; personal calibration. |
| M6 | Feed my family | Household setup; need vs forecast chart; suggestions; coverage headline. |
| M7 | Native apps and launch | iOS and Android builds, store listings, monetisation decided (ADR), plant data verified. |
| G1–G6 | Garden care (ADR 0017) | Ornamentals, natives and fruit people already have get care at a glance and jobs on the phone; steps in `docs/GARDEN-CARE-PLAN.md`. |
| Later | Meal plan, diagnosis, weather, varieties, community yields | §8 |

The plant database makes or breaks the app, so D1 comes before the UI work. M1–M2 are the biggest UI work; M5–M6 depend on the yield table, which D1 starts. Data quality is reviewed monthly from `docs/DATA-COVERAGE.md`, `docs/DATA-GAPS.md` and `docs/DATA-WATCH.md` in the repo.

**Guiding principles:** grow what your family eats; perennials, trees and herbs early; permaculture principles (Holmgren's 12) built into data and features, explained in plain words (`docs/PERMACULTURE.md`).

## 11. Open questions

1. Monetisation (§9.2).
2. Name: "PlantKeeper" is also the 2024 app's name; store and trade mark checks per `docs/CLONE-CHECKLIST.md`.
3. ~~Photos at launch (Blaze + budget alert) or later?~~ Blaze since 14 Dec 2026 (ADR 0011); plan images first, journal photos when wanted.
4. How many plants at launch? Suggest 40 common Australian edibles (list in the repo's `docs/PLANT-DATA.md`).
5. FSANZ food-composition licence: CC BY or CC BY-SA? (research §3).
6. Household data: age and sex are personal information; keep it minimal (birth year or age band, optional sex), explain why, and keep it private to the account.
7. ~~Move into the monorepo?~~ No for now; revisit before M7.

## 12. Next steps

1. Alana: decide monetisation and the plant count; confirm the screen list in §3.
2. Write the Claude Design prompt for the screens in §3 (onboarding, garden map, area editor, Today, Feed my family). Drafted 13 Dec 2026: `docs/prompts/DESIGN-SCREENS-PROMPT.md`; it needs Alana's references, three words and a typeface decision before it's sent.
3. Claude Code: M1 brief from §3–§5 and §4, starting with the domain model and the migration.
4. In parallel: compile the yield table for the current 19 plants from the sources in the research doc.
