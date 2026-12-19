# Garden care: plan

_Drafted 19 Dec 2026 from Alana's brief. The decision is ADR 0017. This is the phone work; the big-screen planner (Grow, ADR 0013) is a separate stream._

## The goal, as an example

Alana has carnations, a young hydrangea that's flowering, true lilies (Lilium) and calla lilies. She opens PlantKeeper on her phone, adds them in a minute, and can answer:

- My hydrangea is flowering: do I deadhead it?
- It's still small, but I want cuttings: when is best, and is it big enough?
- Do I deadhead my lilies, or cut them back to the ground? When?
- What do my carnations need, and when?

Home then gives her those jobs at the right time for her postcode, each with a how-to.

## What's there already

- 47 ornamentals in the catalogue with draft care rules (ADR 0008), hidden from PlantKeeper's screens by `isFoodRecord` (`src/data/catalogue.ts`).
- The care engine (`src/domain/care.ts`) turns `care[].when` rules into dated jobs; Home's jobs come from `src/domain/today.ts`.
- How-tos for pruning, deadheading and pinching, dividing and more (`data/learn/how/`).
- Not there: carnation, Lilium, calla lily; a cuttings job (hydrangea's cuttings are only a start-method note); yearly "after it flowers" timing for established plants; a size or age gate; "don't" advice; plants that aren't in a drawn bed or pot.

## Steps

Each is one pull request that leaves the app working. Pull main before each, and merge rather than overwrite where the planner session has changed the same file.

| | Step | Done when |
|---|---|---|
| G1 | **ADR and plan** | ADR 0017, this doc, PLAN §1 and §10, UX-PLAN §11, data gaps logged. |
| G2 | **Care schema v4** (built 19 Dec 2026; variants and look-alikes moved to G3) | New care kinds (take cuttings, with softwood, semi-hardwood or hardwood; cut to the ground); timing after flowering each year, from `look.flowers.seasons`; a size or age gate on a rule; `glance` (deadhead, cut back, prune, cuttings: yes, no or optional, with a reason); `dont` advice; variants where care differs (mophead vs panicle hydrangea). v3 keeps validating. `plants:check` and the care engine tested on the new shapes. |
| G3 | **Plant data** (drafted 19 Dec 2026: carnation, Lilium, arum and calla lily, panicle hydrangea, hydrangea fixed, then 60 more ornamentals and natives and general care for all nine kinds; all unverified) | Drafts for carnation, Lilium and calla lily (with its weed status by state); hydrangea's care fixed (deadhead, cuttings, pruning by type); then about 60 common Australian garden ornamentals and natives in batches of about 10; one general-care record per kind (shrub, bulb, perennial, groundcover, grass, climber, succulent, tree, fern). All sourced, unverified, coverage report updated. |
| G4 | **My plants (domain)** (built 19 Dec 2026: places as their own map in the garden doc, a small rules change; ADR 0017) | A plant can be added to a named place without being drawn, with a rough age (new this year, 1 to 3 years, established); the care engine gives established perennials this year's jobs straight away and repeats them each year; tests on the fake repository. Leaning: a "place" area and the existing `plantedOn`, so no new path or rules change (ADR 0017). |
| G5 | **Phone screens** (built 19 Dec 2026: Garden tab opens My garden on the phone, a sidebar link on desktop; photos for look-alikes still to come; ADR 0017) | My garden (plants by place), Add a plant (search, a "which one is mine?" picker with photos for look-alike names, place, age), a plant's care page with care at a glance in this postcode's months, ornamental jobs on Home, and new how-tos: taking cuttings, cutting back bulbs, deadheading by type. Tried at phone size on the web. |
| G6 | **Native build** | Expo dev build on iOS and Android (EAS), push reminders for jobs. Then journal notes with a photo. |

## Rules that apply throughout

- Every care fact is sourced, in our own words, and unverified until Alana checks it (`CLAUDE.md`). General-care fallbacks are labelled as general.
- No months in data; no northern-hemisphere advice.
- `RECORDS` stays food-only for planning; care screens read `ALL_RECORDS`.
- Gaps go in `docs/DATA-GAPS.md` as they're found.

## Open

- Which 60 plants: start from what Australian nurseries sell most (Gardening Australia's most-asked, Plant Selector+, state "grow me instead" lists), weighted to natives.
- ~~Where "My garden" sits on the phone~~: decided in G5. The Garden tab opens it on the phone; a sidebar link on desktop (ADR 0017).
- Home drops a job two weeks after its date, so a window that stays open longer (taking cuttings through early summer) falls off Home while the care page still says "now". A job with a window, shown until the window closes, would fix it.
- Photos for "which one is yours?" (licensed or our own; `docs/DATA-GAPS.md`).
- Whether a plant can be photographed to add it (needs the Claude server, UX-PLAN §5f); not in this plan.
