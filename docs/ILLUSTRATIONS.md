# Plant illustrations

The app shows a plant's illustration wherever it has one, and its line icon everywhere else, so the set can arrive a
few plants at a time. Decided 16 Dec 2026: keep the current design, and give the food plants an illustrated look.
Decided 17 Dec 2026 (ADR 0014): the look is **watercolour stickers** of the produce itself, as WebP, not flat SVG.

## How to make them

1. **Use a plan that gives you the rights.** Recraft (recraft.ai), model "Recraft V4.1" (raster), made the tests. Its
   free-plan images belong to Recraft, are public and aren't licensed for commercial use; on a paid plan you own what
   you make. Check the terms on the day you start, and note the plan and date under "Where they came from" below.
   Never commit free-plan images.
2. **Make each plant from the style line plus its subject** (`npm run illustrations:prompts`), square (1:1). Don't use a stock picture as a
   reference or a saved style: a stock set's look is someone else's work. Once two or three plants look right, save
   that as a Recraft style from those images and keep it for the whole set.
3. **Save the original** in `art/raw/`, named by the plant's id (`tomato.webp`, `tomato.png`, any of png, jpg, webp).
   Git ignores that folder.
4. **Run `python scripts/sticker.py`** (needs Python 3 and Pillow: `pip install pillow`). It writes
   `assets/illustrations/{id}.webp`: 512 px, cut out like a sticker with a white paper border, the rest transparent.
   The settings at the top of the script (border width, how light counts as paper, smallest splatter kept, quality)
   can be tuned; keep them the same for the whole set.
5. **Run `npm run illustrations:build`.** It checks every file, writes `src/data/illustrations.ts` and lists the food
   plants still without one. Commit the WebPs and `illustrations.ts` together.

Seedling and growing stages (`tomato--seedling.webp`, `tomato--growing.webp`) are for the picture view later; do them
once the grown set is done.

## Where they show

Everywhere a plant's picture appears: `PlantGlyph`, `PlantTile` and `PlantSprite` in `src/ui/icons.tsx` draw the
illustration when the plant (or the plant it's a variety of) has one, and the line icon otherwise. A sticker is drawn
about a third larger than the icon's box (`ART_SCALE`), since its white border makes it read smaller; tinted icon tiles
drop their tint behind it. On the garden map it overflows the plant's spacing circle a little.

## The logo

`assets/brand/logo.webp` (the `Logo` component in `src/ui/icons.tsx`) is a looser watercolour of a whole eggplant,
tomato and carrot side by side, none hidden behind another: Alana wanted it a bit messy and nothing cut off. The web
favicon (`assets/favicon.png`, 48 px) is the tomato sticker alone, which still reads at 16 px. Both were cut out by
`scripts/sticker.py` (Recraft V4.1 raster, Basic plan, 17 Dec 2026).

The native app icon (`assets/icon.png`, opaque, the drawing on white), the Android adaptive icon (foreground inside
the safe circle on a white background, and a monochrome version from the ink and shading for themed icons) and the
splash image (`assets/splash-icon.png`) come from the same original by `python scripts/brand.py` (it reads the
1024 px original at `art/logo.webp`, kept locally like `art/raw/`). The splash shows it 220 px wide on white, through the
`expo-splash-screen` config plugin in `app.json`.

## The checks (src/domain/illustrations.ts)

- Named for a plant in the catalogue or in `data/illustration-list.json`, as above.
- A WebP, 512 × 512 px, with transparency (made by `scripts/sticker.py`).
- At most 60 KB. About 60 plants ride in the app download; lower `QUALITY` in the script if one is over.

## The style line

> Neat watercolour illustration of {subject}, close-up so it fills most of the frame. Confident, clean fine ink
> outline drawn by hand, a few delicate interior detail lines. Watercolour fills the whole shape evenly with soft
> gradients from light to shade, colour staying mostly inside the lines with only a slight soft edge, small white
> highlight. Three or four tiny paint dots nearby at most. Plain pure white background, no text, no labels, no border,
> centred, square.

The same text is `STYLE_LINE` in `src/domain/illustrations.ts`, which the prompts command uses; change both together.
Keep the background plain white: the sticker step needs it to find the drawing. Asking the tool for a transparent
background doesn't work, and its background remover cuts away the soft watercolour edges.

## The list: what to make, in order

`data/illustration-list.json` holds 501 plants, most popular first within each tier, each with its subject: the produce itself, close up
(the fruit, root, head, bunch or flower, not the whole plant), with Australian names. It covers the 57 food plants in
the catalogue and the edibles we don't have data for yet, so the art is ready when their records arrive. Tiers 4 and 5 add flowers and Australian natives, for when the
app grows beyond food plants.

- **Tier 1 (58):** what most Australian home gardens grow: the everyday vegetables, herbs, citrus and berries.
- **Tier 2 (83):** common but less universal: stone fruit and subtropicals, Asian greens and roots, the other
  brassicas and roots, more herbs, and the edible and companion flowers.
- **Tier 3 (55):** specialist: bush foods, nuts, rare fruit, heirloom roots and leafy oddities.
- **Tier 4 (110):** garden flowers: annuals, perennials, bulbs, climbers and shrubs grown for their flowers. Edible
  and companion flowers already in tier 2 (nasturtium, marigold, calendula, cosmos ...) aren't repeated.
- **Tier 5 (111):** Australian natives: shrubs, groundcovers, grasses, ferns, climbers, trees and wildflowers. Bush
  foods are in tier 3.
- **Tier 6 (18):** mushrooms grown at home from kits, logs, straw or wood-chip beds (oyster, shiitake, lion's mane,
  button, wine cap ...). Planned for the next Recraft month (from 17 Jan 2027).
- **Tier 7 (66):** more edibles to consider: bush foods (quandong, Kakadu plum, riberry ...), tropical and rare fruit,
  heat-tolerant spinach substitutes, unusual citrus, spices and beverage plants, staples and roots. Also for the next
  month; prune it freely.

The order is a judgement, not a measurement: no source publishes what Australian gardeners grow most. The plant names
were checked against Gardenate's directory of what it covers (read 17 Dec 2026); Diggers' range couldn't be read
(it refused automated requests) and Yates' pages don't list theirs. Fruit trees, nuts and bush foods come from
general knowledge. Tier 4's kinds follow the Diggers Club's flower menu and The Seed Collection's flower range
(read 18 Dec 2026; neither publishes sales, and most of their pages couldn't be read automatically). Tier 5's
genera follow the Australian Native Plants Society's list of common genera and Ozbreed's native range (read 18 Dec
2026); popularity order within both is a judgement. Add to or reorder the file freely.

`npm run illustrations:prompts` prints the full prompt for each plant still to make, in order (`-- --tier 1` for one
tier, `-- --all` for everything). Plants not in the catalogue yet are kept in `assets/illustrations/` and checked, but
only bundled into the app once a record with the same id exists.

### The credit budget (one month of Recraft Basic: 1,000 credits)

| | Images | Credits (2 each, V4.1 raster) |
|---|---|---|
| One take of every plant | 196 | 392 |
| Retakes, if about 1 in 2 needs another go | ~100 | ~200 |
| Style setup and a few test variations | ~30 | ~60 |
| **Total** | **~326** | **~650** |

That leaves about 350 credits spare, enough for a third take where needed or to start the seedling stage for tier 1.
Make one image per prompt (not two variants): retake only the ones that miss. Work down the list in order, so if the
month runs short it's the tier 3 plants that wait.

## Where they came from

Record the tool, plan and date for each batch here (the licence depends on the plan the files were made on).

| Batch | Plants | Tool and plan | Date |
|---|---|---|---|
| 1 | Tier 1: the 58 most popular (`data/illustration-list.json`) | Recraft V4.1 raster, Basic plan (paid: commercial rights, private), made through the Recraft connector; 6 retakes | 17 Dec 2026 |
| 2 | Tier 2: 83 plants | Recraft V4.1 raster, Basic plan, made by a delegated agent; 13 retakes | 17 Dec 2026 |
| 3 | Tier 3: 55 plants | Recraft V4.1 raster, Basic plan, made by a delegated agent; 10 retakes | 17 Dec 2026 |
| 4 | Tier 4: 110 flowers | Recraft V4.1 raster, Basic plan, made by a delegated agent; 10 retakes | 18 Dec 2026 |
| 5 | Tier 5: 111 Australian natives | Recraft V4.1 raster, Basic plan, made by a delegated agent; 9 retakes, then 23 more with sharper subjects (32 images) | 18 Dec 2026 |

Style tests (not committed, free plan, 17 Dec 2026): lemon, tomato and carrot in Recraft V4.1 raster. They were deleted and remade on the paid plan for batch 1.

Worth retaking when there are credits to spare (accepted, but weak): finger-lime (reads as a cucumber), warrigal-greens
(a thin horizontal sprig, tiny as an icon), tamarillo and persimmon (small in the frame), makrut-lime (leaves not
double-lobed), gai-lan (flowers too big), nasturtium (flower like a hibiscus), endive, cardoon (like bamboo shoots),
jaboticaba (a stiff trunk block), pigface (flower only, no fleshy leaves), illawarra-plum (no seed on top),
lilly-pilly (round, not crowned), cranberry (generic; the species isn't pinned down).

From batches 4 and 5 (18 Dec 2026). Flowers: love-lies-bleeding (a short cone, not a drooping rope), stock (spike cut
flat), torenia, portulaca (a closed bud), statice (like lilac), strawflower (like a chrysanthemum), bulbine (a dense
cone), begonia (blobby leaf), canna (leaf too big), hellebore (a closed bud, pink leaf), primula (muddy leaves),
delphinium (sparse), canterbury-bells (one bell), hydrangea (highlight hole); the white flowers (orchid, calla-lily,
tuberose, ammi) are shaded only in grey. Natives: scribbly-gum and ghost-gum (odd shapes, not retaken),
firewheel-tree (airy), tree-fern (hard cut edge), leschenaultia (a little crocus-like), everlasting-pink (small),
crowea (small flower), bloodwood (gumnuts like pots), grevillea, golden-wattle and silver-wattle (balls not fluffy).

Learned in batch 1: a Recraft style saved from two of the images pulled every subject towards them (lettuce came out as a yellow lemon shape), so the set uses the plain prompt; `scripts/sticker.py` crops and scales each drawing to the same size, which keeps the set consistent. Herbs and leaves with look-alikes (parsley, rocket, sage, lemongrass) needed their shape spelled out in the subject.

## A note on rights

Generated images may not be protected by copyright in Australia or elsewhere, because no person drew them. That
mostly means others could copy them; it doesn't stop the app using them. The tool's own terms decide whether we may
use them commercially, hence the paid plan.

Recraft's terms for paid plans (read by Alana on 17 Dec 2026): the subscriber keeps full ownership and commercial
rights over what they generate, the images stay private (out of the public gallery), and the rights remain after the
subscription ends. So one paid month is enough for the set.
