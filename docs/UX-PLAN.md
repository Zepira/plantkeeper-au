# PlantKeeper: UX redesign plan

_Drafted 14 Dec 2026 from Alana's brief and answers. Sits on top of `docs/PLAN.md` (features and data) and replaces its §3 navigation and screen list. The design prompt that follows from it is `docs/prompts/DESIGN-PROMPT.md`._

## 1. Why a redesign

Every milestone in PLAN (D1, M1–M6) is built and merged, with later refinements: sun and shade by season from the map, "Plant your beds", pests and problems, reference photos, onion day-length timing. The engine works. The experience doesn't yet:

- About 25 screens grew one milestone at a time inside a four-tab shell. The same job has several entrances (Plan tab, garden map, bed editor, Start here, Settings).
- **Pots are painful.** Alana wants to grow mostly in pots and would have to add them one by one.
- **Beds and pots can't be planted in one view.** The tray, the bed editor and Fill my beds overlap.
- **Nothing snaps the way you expect**, so the map feels half finished.
- The app is garden-first only: you must draw beds before it tells you anything, though what you need depends on what you want to eat.

## 2. Decisions (14 Dec 2026)

| Topic | Decision |
|---|---|
| Look | Soft botanical and clean: cream, sage and terracotta, lots of space, simple cards (first inspiration image, Plot Ahead, Grenu). |
| Feel | Calm and uncluttered, with a little whimsy. |
| Plants | Shown as **botanical illustrations**. |
| Garden view | **Edit in 2D** top-down; a **picture view** on top (illustrated or 3D) with a month slider and sun. |
| Devices | **Big screen for planning** (computer or tablet); **phone for daily use** (jobs, logging, browsing, shopping list). |
| Home | A **dashboard whose focus is today's jobs**. |
| First flow | Since 19 Dec 2026 (ADR 0016): **four getting-started steps** after the welcome (about you and what you eat, your garden, your growing summary, plan it). Before: two doors, "Map my garden" or "Tell me what I need". |
| Pots | **Pot areas the app fills**: draw a zone, the app works out and arranges the pots; any pot can still be moved or swapped. |
| Site map from an image | **Claude draws it from day one** (needs a server: Firebase Blaze plan, A$5 budget alert, an ADR). Tracing by hand is the fallback. |
| 3D bed planner | **Separate app, shared plant data.** PlantKeeper stays food-first; its picture view is its own. |
| Screens designed now for later features | Savings and costs; What's wrong with my plant? (photo diagnosis); Meal ideas from the garden. Surplus sharing and preserving stay in PLAN §8. |

## 3. Principles

1. **One garden, one canvas.** Beds, pot areas, trees and plants are edited in the same view. Opening a bed zooms into it in place; it never goes to another screen.
2. **Either direction works.** Start from the space you have or from the food you want. The app converts one into the other at any time.
3. **The app does the tedious part.** It proposes pots, layouts, dates and lists; the person adjusts. Every proposal can be undone.
4. **Everything snaps.** Grid, edges, centres, equal gaps and rows, with visible guides.
5. **Show, then tell.** A picture of the garden through the year before a list of facts; a plain reason beside every warning.
6. **Honest and calm.** Ranges not promises, "unverified" labels designed in, no streak pressure.

## 4. Structure

Five places, the same on both devices (a sidebar on big screens, a tab bar on the phone):

| Place | What it holds | Replaces |
|---|---|---|
| **Home** | Greeting and season line; **today's jobs** (tick, snooze, how-to); ready to pick with one-tap weighing; this week ahead; small tiles for harvest so far, savings, and "your garden covers about X% of your veg"; one tip. | Today, Harvests entry, Start here tips |
| **Garden** | The canvas: **Plan view** (2D edit) and **Picture view** (through the months, with sun and shade). Tray of plants. Site map from an image. Several gardens. | Garden list, garden map, bed editor, Plant your beds, area sheet |
| **Grow** | What to grow and how much: the food list for the family, "what you need" (beds, pots), the year chart, Feed my family, gaps and gluts. | Plan, Year, Feed my family, Family's year, Start here picks, Picker |
| **Shed** | What to get and what you have: shopping list (pots, potting mix, seeds, seedlings, stakes), what's bought, costs, savings. | new |
| **Learn** | Plant library, beginner course, how-tos, **What's wrong with my plant?**, meal ideas. | Learn, plant detail, pests and problems |

Journal and harvest history open from Home and from any bed or plant. Account, household answers and settings sit behind the avatar.

**Phone and big screen split.** The phone does: Home, ticking jobs, weighing harvests, journal notes with a photo, the shopping list in the shop, plant pages, diagnosis, the picture view, and small garden edits (move a pot, swap a plant, accept a suggestion). Drawing a garden from scratch and tracing an image are designed for the big screen; on the phone they are offered through "Tell me what I need", ready-made shapes and Claude's site map, so a phone-only user is never stuck.

## 5. Key flows

### 5a. Welcome, then getting started

_Changed 19 Dec 2026 (ADR 0016): the two doors below became a four-step checklist. Step 2 keeps both ways in (a quick start of equal beds, or the map) and "No garden yet: tell me what I need". The checklist is the page after the welcome, sits at the top of Start here, and is where Home leads until a plan exists._

The welcome questions stay (postcode, goals, experience, space, time, foods, household, pets), skippable. Then one screen with two doors:
- **Map my garden:** "I have beds or a space to plan." → site map from an image, a ready-made shape, or draw.
- **Tell me what I need:** "I know what I want to eat." → plants first (5b).

### 5b. Plants first ("Tell me what I need")
1. **Pick foods** (already ticked in the welcome if answered) and how much of the family's supply to aim for: a taste, about half, as much as we can.
2. **Where will they grow?** Pots only, beds only, or a mix; rough space if known ("a 3 m balcony", "a 6 × 4 m yard", "not sure").
3. **What you need:** the app proposes containers from each plant's spacing, root depth and minimum pot size, and the amounts from the family estimate. For example "14 pots: 6 × 30 cm, 5 × 40 cm, 3 × 50 cm, and one 1.2 × 2.4 m raised bed", each line showing what goes in it and why. Sliders trade ambition against space ("fits a 3 m balcony: drop the pumpkin, halve the tomatoes").
4. **Make my garden:** creates a garden with a pot area and beds already arranged and planted (tall on the south side, same water needs together), ready to move around.
5. **Shed list** is generated: pots by size, litres of potting mix, seeds or seedlings by planting date, stakes and ties. Tick off what you already own.

The same "what you need" works in reverse from an existing garden: "you have room for 9 more pots; here's what they'd add".

### 5c. Pot areas
- Draw (or accept) a zone such as "Balcony" or "Back step": a rectangle with sun hours from the map.
- The app packs it with the pots the chosen plants need and lays them out in tidy rows with access gaps. One pot can hold a combination (a 50 cm pot of basil, chives and parsley) when water and sun needs match.
- The area shows a summary ("14 pots, 9 planted, room for 3 more"). Opening it zooms in; each pot can be dragged, resized to the next standard size, swapped, or emptied.
- A **list view** of the same pots (by plant or by size) for people who never want to drag anything.
- Pots are never added one by one unless the person wants to: "Add pots" takes a count and a size.

### 5d. Planting in one view
- One tray, docked beside the canvas (bottom sheet on the phone), listing chosen plants with counts placed and still to place.
- Pick up a plant: every bed, pot area and pot lights up with a fit and a reason ("8 h sun, room for 3"; "too shady in winter"; "pot too small"). Drop it, or tap to place.
- **Planting tools**, the same in beds and pot areas: single plant, a row (drag out a line, plants space themselves), fill (an area with one crop), patch (small crops sown thickly), and **Arrange for me**.
- **Snapping with guides:** 10 cm grid, bed edges, plant centres, equal spacing along a row, and alignment to neighbouring beds. Spacing circles turn amber or red before you let go.
- Plan health is a quiet strip that opens to the list; each issue points at the plant and offers a fix.
- A **date control** on the canvas steps through the year, so succession and free ground are seen in place.

### 5e. Picture view
- The same garden drawn as a picture, plants at their size for the month chosen: seedlings, full growth, fruit, bare ground after harvest.
- A **month slider** with play; under it three short lists for that month: **To do, To pick, In flower** (flowers matter for pollinators).
- **Sun and shade:** a time-of-day control shows shadows from the house, fences, trees and tall crops in that season, and each bed's sun hours. The numbers come from the existing shade engine; the picture makes them understandable.
- Look only: all editing happens in Plan view, one tap away.
- Whether this is illustrated 2.5D or real 3D is an open choice for the design directions; it must run well on a phone.

### 5f. Site map from an image (Claude draws it)
1. Add a floor plan, a site plan from the council or builder, or a satellite screenshot.
2. Claude proposes the outline: house, fences, paths, sheds, trees, existing beds and lawn, and where north is.
3. **Set the scale** by marking one length you know ("this fence is 12 m").
4. **Review:** each proposed shape is listed with a confidence note; accept, fix or delete; confirm north. Nothing is saved until confirmed.
5. The map opens with sun hours already estimated, and suggests where beds and pot areas would do best.

Fallback and always available: trace over the image by hand, or start from a ready-made shape. Needs a server function calling Claude (Blaze plan, budget alert, rate limit per account, images deleted after processing unless the person keeps them).

### 5g. Daily loop (phone)
Open → Home: "3 jobs today" → tap a job for how and why → tick → "Ready to pick: cherry tomatoes" → weigh in one tap → the savings tile moves. A problem? → **What's wrong with my plant?** → photo → likely causes from the plant's own pests-and-problems data, what to do, a note saved to the journal.

## 6. Screens for later features (designed now, built later)

- **Savings and costs (Shed):** what you spent (from ticked shopping items and added costs) against the value of what you picked, using the prices you usually pay; break-even date; best-value crops.
- **What's wrong with my plant? (Learn, and from any plant):** photo, plant and symptoms → ranked causes with confidence, treatment in the friendly-first order, prevention; always says when to ask a nursery. Shares the Claude server with the site map.
- **Meal ideas (Home and Grow):** "ripe this week" → a few meal ideas tagged to those crops; later a weekly plan.

## 7. What carries over unchanged

The plant data and its rules, climate per postcode, planting windows, care-task engine, plan checks, shade engine, yield forecasts, consumption model, harvest calibration, sign-in, Firestore paths. The redesign is the shell, the canvas and three new flows (plants first, pot areas, site map), not the domain.

## 8. Build order after a design direction is chosen

| | Step | Notes |
|---|---|---|
| U1 | New shell | Five places, Home dashboard, theme tokens from the chosen direction, botanical illustration slots (placeholder art first). |
| U2 | One canvas | Zoom-in-place beds, single tray, planting tools, snapping with guides, date control. Retires the separate bed editor. |
| U3 | Pot areas | Packing, combinations, list view, "Add pots" by count. |
| U4 | Plants first and the Shed | "What you need", Make my garden, shopping list. |
| U5 | Picture view | Month slider, three lists, sun and shade. |
| U6 | Claude site map | ADR, Blaze, server function, review step. Also unlocks diagnosis. |
| U7 | Savings, diagnosis, meal ideas | In that order. |

## 9. Open questions

1. **Illustrations.** About 60 food plants need botanical art in one style, ideally at three growth stages for the picture view. Commission an illustrator, generate and hand-correct, or start from public-domain botanical plates? This is the largest new cost and it shapes the design direction.
2. **A disliked reference.** The design method asks for one. Assumed for now: the current app (dense, text-led) and game-like dashboards with characters.
3. **Satellite images.** People can upload their own screenshot. Fetching aerial imagery by address inside the app needs a paid imagery licence; leave out unless wanted.
4. **Costs of the Claude features.** Site map and diagnosis have a per-use cost. This pushes the pricing decision (PLAN §9.2) towards a subscription or a metered allowance.
5. **A mascot?** "A little whimsical" could mean small touches only, or a character. The prompt asks one direction to propose one.
6. **Picture view: illustrated or 3D?** Decide from the design options and a phone performance test.
7. Name and trade mark checks are still open (PLAN §11.2).

## 10. Grow as the planner (17 Dec 2026)

Alana's brief, with her answers; the decision is ADR 0013. It replaces §4's Garden and Grow rows and §5d–5e on big screens.

- **Garden = layout.** Beds, pot gardens, structures, your property (lawn, drawn under everything), the aerial photo or traced plan, north, ruler, snapping, sun map. Nothing about plants.
- **Grow = the planner.** Opens on the garden's beds (no photo underneath), one month at a time, with a Beds / Year switch.
  - Plants drawn at their stage for the month: seedling sprout when young, the plant (illustration, else its icon) when grown, flowering and picking marked.
  - Right panel, top to bottom: **Suggested for your family** (from the consumption model: plants and kg a year), **Your plants** (planned, planted, still to place; drag from here), **Add another plant**, and **In the garden this month** (planned vs planted, tick when it's in; to pick; in flower).
  - **Drag onto a bed:** places what's still needed on the bed's 10 cm grid at the plant's spacing, nearest the drop. **Onto a pot garden:** one new pot per plant at its pot size. Date: the month shown, else the next planting time.
- **Phone:** Grow stays as it is for now; the planner is for big screens.

**Later:** underplanting (a low crop sharing ground under a tall one: lettuce under tomatoes, the Three Sisters). Needs a height layer per plant and a rule for which pairs share light and water.

## 11. Caring for the garden you have (19 Dec 2026)

Alana's brief; the decision is ADR 0017, the steps `docs/GARDEN-CARE-PLAN.md`. Phone first.

- **My garden:** every plant a person has, grouped by place ("front garden", "blue pot", a drawn bed), food or not. A plant needn't be on the map.
- **Add a plant:** search; when a common name covers different plants ("lily"), a "which one is mine?" picker with photos; then where it is and roughly how old (new this year, 1 to 3 years, established).
- **A plant's care page** opens on **care at a glance**: deadhead? cut back, and how far? when to prune? when to take cuttings, and is it big enough yet? Each a plain yes, no or optional with a reason and this postcode's months, then the "don't" mistakes, then the how-tos.
- **Home** gets their jobs alongside the food garden's.
- **Where My garden sits (G5):** the phone's Garden tab opens My garden, with a Map button to the drawn garden; on a wide screen Garden stays the map and My plants is a sidebar link. Getting started offers "I have plants already: look after them", and Home opens on Today once anything is in the ground.

