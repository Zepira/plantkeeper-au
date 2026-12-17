# Plant illustrations

The app shows a plant's illustration wherever it has one, and its line icon everywhere else, so the set can arrive a
few plants at a time. Decided 16 Dec 2026: keep the current design, and give the food plants an illustrated look.
Decided 17 Dec 2026 (ADR 0013): the look is **watercolour stickers** of the produce itself, as WebP, not flat SVG.

## How to make them

1. **Use a plan that gives you the rights.** Recraft (recraft.ai), model "Recraft V4.1" (raster), made the tests. Its
   free-plan images belong to Recraft, are public and aren't licensed for commercial use; on a paid plan you own what
   you make. Check the terms on the day you start, and note the plan and date under "Where they came from" below.
   Never commit free-plan images.
2. **Make each plant from the style line plus its subject** below, square (1:1). Don't use a stock picture as a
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

## The checks (src/domain/illustrations.ts)

- Named for a catalogue plant, as above.
- A WebP, 512 × 512 px, with transparency (made by `scripts/sticker.py`).
- At most 60 KB. About 60 plants ride in the app download; lower `QUALITY` in the script if one is over.

## The style line

> Neat watercolour illustration of {subject}, close-up so it fills most of the frame. Confident, clean fine ink
> outline drawn by hand, a few delicate interior detail lines. Watercolour fills the whole shape evenly with soft
> gradients from light to shade, colour staying mostly inside the lines with only a slight soft edge, small white
> highlight. Three or four tiny paint dots nearby at most. Plain pure white background, no text, no labels, no border,
> centred, square.

Keep the background plain white: the sticker step needs it to find the drawing. Asking the tool for a transparent
background doesn't work, and its background remover cuts away the soft watercolour edges.

## The subjects

The produce itself, close up: the fruit, root, head, bunch or flower, not the whole plant, and no roots unless the
root is what's eaten. Australian names.

| Id | Plant | Subject |
|---|---|---|
| `apple` | Apple | two round red-green apples with one leaf on a short stem |
| `asparagus` | Asparagus | a small bundle of green asparagus spears with purple-tinged tips |
| `basil` | Basil | a sprig of basil with broad glossy green leaves |
| `beetroot` | Beetroot | a round deep-red beetroot with a few red-veined green leaves and a thin tail root |
| `broccoli` | Broccoli | a domed green head of broccoli on a short thick stalk |
| `beans` | Bush beans | a small bunch of slim green bean pods |
| `cabbage` | Cabbage | a round green cabbage with its outer leaves folding open |
| `capsicum` | Capsicum | a single glossy red capsicum with its green stalk |
| `carrot` | Carrot | a single orange carrot with its feathery green top, lying diagonally |
| `cauliflower` | Cauliflower | a white cauliflower head cupped in green leaves |
| `chilli` | Chilli | two slender chillies, one red and one green, with their stalks |
| `chives` | Chives | a small bunch of thin hollow chive leaves with one round mauve flower |
| `coriander` | Coriander | a sprig of coriander with flat lacy leaves |
| `cosmos` | Cosmos | a single pink cosmos flower with a few fine feathery leaves |
| `cucumber` | Cucumber | a single green cucumber with a small yellow flower at its tip |
| `eggplant` | Eggplant | a single glossy deep-purple eggplant with its green cap |
| `feijoa` | Feijoa | two oval green feijoas, one cut in half to show its cream flesh |
| `fig` | Fig | two purple-brown figs, one cut in half to show its pink centre |
| `fennel` | Florence fennel | a pale swollen fennel bulb with short feathery fronds |
| `garlic` | Garlic | a white garlic bulb with a loose clove beside it |
| `garlic-chives` | Garlic chives | a small bunch of flat garlic chive leaves with small white star flowers |
| `kale` | Kale | a few curly dark green kale leaves |
| `lavender` | Lavender | a small bunch of purple lavender flower spikes |
| `lemon` | Lemon | two whole lemons with one green leaf on a short stem |
| `lemon-myrtle` | Lemon myrtle | a sprig of long glossy lemon myrtle leaves with small cream flowers |
| `lemongrass` | Lemongrass | a few lemongrass stalks with pale bases and long arching green blades |
| `lettuce` | Lettuce | a loose-leaf lettuce head with ruffled light green leaves |
| `lime` | Lime | two green limes with one glossy leaf |
| `marigold` | Marigold | two orange and yellow pompom marigold flowers |
| `mint` | Mint | a sprig of mint with bright toothed leaves |
| `mulberry` | Mulberry | a small cluster of dark purple mulberries with one broad leaf |
| `nasturtium` | Nasturtium | an orange nasturtium flower with one round leaf |
| `onion` | Onion | a brown-gold onion with dry papery skin |
| `oregano` | Oregano | a sprig of oregano with small round leaves and tiny pink flowers |
| `parsley` | Parsley | a sprig of curly parsley with bright green leaves |
| `passionfruit` | Passionfruit | two purple passionfruit, one cut open to show the yellow pulp and seeds |
| `perennial-basil` | Perennial basil | a sprig of perennial basil with purple-tinged leaves and a mauve flower spike |
| `potato` | Potato | three potatoes with pale brown skin, a little soil on them |
| `pumpkin` | Pumpkin | a grey-blue pumpkin with a short curled stalk |
| `radish` | Radish | a small bunch of round red radishes with white tips and short green leaves |
| `rhubarb` | Rhubarb | a few thick red rhubarb stalks with the leaf trimmed short |
| `rockmelon` | Rockmelon | a netted orange-tan rockmelon with a wedge cut to show the orange flesh |
| `rosemary` | Rosemary | a sprig of rosemary with needle-like leaves and small blue flowers |
| `sage` | Sage | a sprig of sage with soft grey-green oval leaves |
| `silverbeet` | Silverbeet | a few big glossy dark green silverbeet leaves on wide white stems |
| `snow-peas` | Snow peas | a small bunch of flat green snow pea pods |
| `spring-onion` | Spring onion | a small bunch of spring onions with white bases and green tops |
| `strawberry` | Strawberry | three red strawberries with green caps and one leaf |
| `sunflower` | Sunflower | a single big yellow sunflower head |
| `sweet-corn` | Sweet corn | a cob of sweet corn with its husk pulled back and a few silks |
| `sweet-potato` | Sweet potato | two orange-skinned sweet potatoes |
| `thyme` | Thyme | a sprig of thyme with tiny leaves on woody stems |
| `tomato` | Tomato | a single ripe red tomato with its green star-shaped calyx and short stem |
| `vietnamese-mint` | Vietnamese mint | a sprig of Vietnamese mint with narrow pointed leaves marked with dark chevrons |
| `warrigal-greens` | Warrigal greens | a sprig of warrigal greens with thick triangular fleshy leaves |
| `zinnia` | Zinnia | two bright layered zinnia flowers, one pink and one orange |
| `zucchini` | Zucchini | a single green zucchini with its yellow flower still attached |

The 59 ornamental plants (the look-and-feel set) keep their icons for now.

## Where they came from

Record the tool, plan and date for each batch here (the licence depends on the plan the files were made on).

| Batch | Plants | Tool and plan | Date |
|---|---|---|---|
| | | | |

Style tests (not committed, free plan, 17 Dec 2026): lemon, tomato and carrot in Recraft V4.1 raster.

## A note on rights

Generated images may not be protected by copyright in Australia or elsewhere, because no person drew them. That
mostly means others could copy them; it doesn't stop the app using them. The tool's own terms decide whether we may
use them commercially, hence the paid plan.
