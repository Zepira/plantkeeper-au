# How auto-arrange lays out a bed (research, 18 Dec 2026)

What Alana asked for: crops grouped together, in simple rows, with alternate rows only where there's a good companion reason.

## What the sources say

- **Rows or blocks of one crop are the usual home-garden layout.** Colorado State University Extension describes the block (or "wide row") style for raised beds: each crop in its own block, at equal spacing both ways, which packs more into a bed than field rows. https://extension.colostate.edu/resource/block-style-layout-in-raised-bed-vegetable-gardens/
- **Orientation:** the WA Department of Agriculture recommends beds run roughly north–south for even sun, and notes the WA growing season is in winter, when the sun is low in the north. https://www.agric.wa.gov.au/waterlogging/raised-beds-design-layout-construction-and-renovation
- **Tall crops on the side away from the sun.** Most guides say to put tall crops on the north side, but they're written for the northern hemisphere. In Australia the sun is in the north, so tall crops go on the **south** side. We found no Australian guide that says this in so many words: it's our reading of the sun's path, and it matches the shade rules already in `checkPlan`.
- **Alternate rows (intercropping):** research finds mixed or alternate-row planting can use land a little more efficiently and help with pests. But it's harder to plan and manage, and the gains are small unless the rows are close. SARE says alternate rows or strips are the simpler form and keep some of the pest-control benefit. https://www.sare.org/publications/crop-rotation-on-organic-farms/Guidelines-for-Intercropping/ · ATTRA (definitions): https://webarchive.library.unt.edu/eot2008/20081204185116/http://www.attra.org/attra-pub/intercrop.html · Texas A&M AgriLife on intercropping trials: https://agrilifetoday.tamu.edu/2017/09/05/intercropping-boosts-vegetable-production/

## What we built (and why)

- Each crop gets its own **block of rows running east–west**, packed from the south edge. Tall crops and climbers go first, so they take the south rows and shade nothing (`autoArrange`, `fillGarden`).
- Plants in a row are spaced at their in-row spacing, and rows are one spacing apart (equal spacing, as in the block style). We don't use the wider "between rows" spacing from the plant records: that's for field rows with paths, and a bed is reached from its edges.
- **Not yet:** alternate rows for companion pairs. The evidence for home gardens is weak and it's harder to manage, so blocks are the default. The keep-apart rules still apply. If we add it later, it belongs to a pair with a sourced reason in the plant data (`neighbours.companions`), and only as alternate rows, never mixed spot by spot.
