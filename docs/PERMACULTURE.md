# Permaculture in PlantKeeper

David Holmgren's 12 design principles (from *Permaculture: Principles and Pathways Beyond Sustainability*, 2002), each in one line on what it means for a home food garden, in our own words, and which app feature or data field carries it. Principles the app doesn't support yet are flagged and logged in `docs/DATA-GAPS.md`.

| # | Principle | For a home food garden | Where it lives in the app |
|---|---|---|---|
| 1 | Observe and interact | Watch your garden through a season (sun, shade, water, what thrives) before you change much. | The "Watch before you change things" tip (`data/tips/observe-first.md`); the south-side rule for tall plants (`src/domain/garden.ts`). **Not yet:** a way to record what you see (journal, M3) or to say "this was wrong for me". |
| 2 | Catch and store energy | Grow food that stores (pumpkins, potatoes, garlic), preserve gluts, and use the sun and rain your garden already gets. | `kitchen` and `harvest.keepsDays`; `storage` in the consumption baselines; preserves in the family's year. **Not yet:** rainwater and water-harvesting advice. |
| 3 | Obtain a yield | Grow things your family eats, and get something back early, even while trees grow. | Start here ranks by family likes first (`src/domain/recommend.ts`); `yield`; "Your family's year" (`src/domain/consumption.ts`). |
| 4 | Apply self-regulation and accept feedback | Notice what didn't work and adjust next season. | The feedback multiplier (step 9 of `docs/CONSUMPTION-MODEL.md`, `feedbackMultiplier`); plan checks with plain reasons (`src/domain/checks.ts`). **Not yet:** season-end feedback in the app. |
| 5 | Use and value renewable resources and services | Let plants do the work: bees for pollination, legumes for nitrogen, mulch for soil. | `permaculture.functions` (nitrogen fixer, pollinator attractor, beneficial-insect habitat); the "flowers for pollinators" tip. |
| 6 | Produce no waste | Compost scraps, chop and drop prunings as mulch, share the glut. | `permaculture.chopAndDrop`; the `chop-and-drop` care task; the "Share the glut" tip. **Not yet:** surplus sharing (later milestone). |
| 7 | Design from patterns to details | Start from your climate and the sun's path, then pick plants and places. | Dates from the postcode's own climate (`src/domain/windows.ts`, `src/domain/seasons.ts`); the south-side band for tall plants. |
| 8 | Integrate rather than segregate | Put plants that help each other together; build guilds around trees. | `neighbours` with evidence levels; `permaculture.guild`; companions in the bed layout. |
| 9 | Use small and slow solutions | Start with one bed or a few pots and grow from there. | The "Start small" tip; three short groups on Start here; "15 minutes a week" lowers high-effort picks. |
| 10 | Use and value diversity | Mix families, layers and flowers; diversity spreads risk. | `permaculture.layer`, `identity.family` (for rotation, M2). **Not yet:** a diversity check on a plan (families, layers). |
| 11 | Use edges and value the marginal | Use the narrow strips, fence lines and pots; climbers go up, not out. | `space.climbs`, `space.sill`, pots with sizes. **Not yet:** edge placement on the garden map (M1). |
| 12 | Creatively use and respond to change | Plant for the season you're in, and succession-plant as crops finish. | Seasonal picks on Start here; "This season's food"; staggered batches so harvests spread out (`src/domain/succession.ts`). **Not yet:** suggesting a follow-on crop when a bed empties (PLAN §6a gaps, M2). |

Zones: `permaculture.zone` places each plant by how often you visit it: 0 kitchen bench or window (herbs you snip daily), 1 by the back door (salad, herbs, daily picks), 2 orchard and further out (trees, sprawling crops). Perennials and trees come first in Start here because they take the longest.
