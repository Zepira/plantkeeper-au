# Plant illustrations

The app shows a plant's illustration wherever it has one, and its line icon everywhere else, so the set can arrive a
few plants at a time. Decided 16 Dec 2026: keep the current design, and give the food plants an illustrated look.

## How to make them

1. **Use a tool that makes real vectors, on a plan that gives you the rights.** Recraft (recraft.ai) generates SVG and
   can save a style so every plant matches. Its free-plan images belong to Recraft, are public and aren't licensed for
   commercial use; on a paid plan you own what you make. Check the terms on the day you start, and note the plan and
   date under "Where they came from" below.
2. **Set the style once** from the style line below, with no stock picture as a reference (a stock set's look is
   someone else's work). Make two or three plants, adjust until they're right, then save that as the style and keep it
   for the whole set.
3. **Make each plant from its line in the prompt list,** starting with the grown plant. Seedling and growing stages
   are for the picture view later; do those once the grown set is done.
4. **Export SVG,** name it by the plant's id, and put it in `assets/illustrations/`:
   `tomato.svg`, `tomato--seedling.svg`, `tomato--growing.svg`.
5. **Run `npm run illustrations:build`.** It checks every file, writes `src/data/illustrations.json` and lists the
   food plants still without one. Commit the SVGs and the JSON together.

## The checks (src/domain/illustrations.ts)

- Named for a catalogue plant, as above.
- An SVG with a `viewBox`, so it scales.
- No scripts, event handlers, `foreignObject`, links to anything outside the drawing, or embedded pictures (PNG or
  JPEG inside the SVG). These would let a file run code or fetch from elsewhere, or would be a picture, not vectors.
- At most 120 KB after the prolog, comments and metadata are stripped. If a file is bigger, re-export with fewer
  paths or simplify it in a vector editor. About 60 plants by 3 stages ride in the app download.

## The style line

> Flat vector illustration of a single food plant, centred on a plain white background, no text, no border, no
> shadow on the ground. Soft, even shading in two or three tones per colour, clean outlines in a darker shade of the
> fill rather than black. Natural, slightly bright colours. Leaves drawn clearly enough to tell the plant apart.
> Root crops show their root below a hint of soil. Square composition, the plant filling about 80% of the frame.

## The prompt list

Each prompt is the style line, then the subject. Australian names. Seedling and growing are the same for most plants,
so adjust them where the plant looks different young (a fruit tree is a young tree in a nursery pot).

| Id | Plant | Grown (with its harvest) | Growing | Seedling |
|---|---|---|---|---|
| `apple` | Apple | a small apple tree branch with green leaves and two round red-green apples | a half-grown apple tree, leafy, no fruit yet | a young apple tree in a nursery pot |
| `asparagus` | Asparagus | a bundle of green asparagus spears rising from soil, with a little feathery fern behind | a half-grown asparagus plant, leafy, before it flowers or crops | a young asparagus seedling with its first true leaves, in a little soil |
| `basil` | Basil | a bushy basil plant with broad glossy green leaves | a half-grown basil plant, leafy, before it flowers or crops | a young basil seedling with its first true leaves, in a little soil |
| `beetroot` | Beetroot | a beetroot with a round deep-red root, red-veined green leaves and thin roots | a half-grown beetroot plant, leafy, before it flowers or crops | a young beetroot seedling with its first true leaves, in a little soil |
| `broccoli` | Broccoli | a broccoli plant with a domed green head among blue-green leaves | a half-grown broccoli plant, leafy, before it flowers or crops | a young broccoli seedling with its first true leaves, in a little soil |
| `beans` | Bush beans | a bush bean plant with heart-shaped leaves and slim green pods hanging | a half-grown bush beans plant, leafy, before it flowers or crops | a young bush beans seedling with its first true leaves, in a little soil |
| `cabbage` | Cabbage | a round green cabbage with outer leaves folding open | a half-grown cabbage plant, leafy, before it flowers or crops | a young cabbage seedling with its first true leaves, in a little soil |
| `capsicum` | Capsicum | a capsicum plant with one glossy red capsicum and one green one | a half-grown capsicum plant, leafy, before it flowers or crops | a young capsicum seedling with its first true leaves, in a little soil |
| `carrot` | Carrot | a carrot with an orange tapering root, feathery green top and fine roots | a half-grown carrot plant, leafy, before it flowers or crops | a young carrot seedling with its first true leaves, in a little soil |
| `cauliflower` | Cauliflower | a cauliflower with a white curd wrapped in green leaves | a half-grown cauliflower plant, leafy, before it flowers or crops | a young cauliflower seedling with its first true leaves, in a little soil |
| `chilli` | Chilli | a chilli bush with small slender red and green chillies | a half-grown chilli plant, leafy, before it flowers or crops | a young chilli seedling with its first true leaves, in a little soil |
| `chives` | Chives | a clump of thin hollow chive leaves with two round mauve flowers | a half-grown chives plant, leafy, before it flowers or crops | a young chives seedling with its first true leaves, in a little soil |
| `coriander` | Coriander | a coriander plant with flat lacy leaves | a half-grown coriander plant, leafy, before it flowers or crops | a young coriander seedling with its first true leaves, in a little soil |
| `cosmos` | Cosmos | cosmos flowers in pink and white on fine feathery stems | a half-grown cosmos plant, leafy, before it flowers or crops | a young cosmos seedling with its first true leaves, in a little soil |
| `cucumber` | Cucumber | a cucumber vine with broad leaves, a yellow flower and a green cucumber | a half-grown cucumber plant, leafy, before it flowers or crops | a young cucumber seedling with its first true leaves, in a little soil |
| `eggplant` | Eggplant | an eggplant plant with a glossy deep-purple eggplant and a green cap | a half-grown eggplant plant, leafy, before it flowers or crops | a young eggplant seedling with its first true leaves, in a little soil |
| `feijoa` | Feijoa | a feijoa branch with grey-green leaves and two oval green feijoas | a half-grown feijoa tree, leafy, no fruit yet | a young feijoa tree in a nursery pot |
| `fig` | Fig | a fig branch with large lobed leaves and two purple-brown figs | a half-grown fig tree, leafy, no fruit yet | a young fig tree in a nursery pot |
| `fennel` | Florence fennel | a Florence fennel with a pale swollen bulb and feathery fronds | a half-grown florence fennel plant, leafy, before it flowers or crops | a young florence fennel seedling with its first true leaves, in a little soil |
| `garlic` | Garlic | a garlic plant with long flat leaves and a white bulb with roots | a half-grown garlic plant, leafy, before it flowers or crops | a young garlic seedling with its first true leaves, in a little soil |
| `garlic-chives` | Garlic chives | a clump of flat garlic chive leaves with small white star flowers | a half-grown garlic chives plant, leafy, before it flowers or crops | a young garlic chives seedling with its first true leaves, in a little soil |
| `kale` | Kale | a kale plant with curly dark green leaves on a short stem | a half-grown kale plant, leafy, before it flowers or crops | a young kale seedling with its first true leaves, in a little soil |
| `lavender` | Lavender | a lavender bush with grey leaves and purple flower spikes | a half-grown lavender plant, leafy, before it flowers or crops | a young lavender seedling with its first true leaves, in a little soil |
| `lemon` | Lemon | a lemon branch with glossy leaves and two yellow lemons | a half-grown lemon tree, leafy, no fruit yet | a young lemon tree in a nursery pot |
| `lemon-myrtle` | Lemon myrtle | a lemon myrtle sprig with long glossy leaves and small cream flowers | a half-grown lemon myrtle plant, leafy, before it flowers or crops | a young lemon myrtle seedling with its first true leaves, in a little soil |
| `lemongrass` | Lemongrass | a clump of lemongrass with long arching blades and pale stalks at the base | a half-grown lemongrass plant, leafy, before it flowers or crops | a young lemongrass seedling with its first true leaves, in a little soil |
| `lettuce` | Lettuce | a loose-leaf lettuce with ruffled light green leaves and short roots | a half-grown lettuce plant, leafy, before it flowers or crops | a young lettuce seedling with its first true leaves, in a little soil |
| `lime` | Lime | a lime branch with glossy leaves and two green limes | a half-grown lime tree, leafy, no fruit yet | a young lime tree in a nursery pot |
| `marigold` | Marigold | a marigold plant with orange and yellow pompom flowers | a half-grown marigold plant, leafy, before it flowers or crops | a young marigold seedling with its first true leaves, in a little soil |
| `mint` | Mint | a mint plant with square stems and bright toothed leaves | a half-grown mint plant, leafy, before it flowers or crops | a young mint seedling with its first true leaves, in a little soil |
| `mulberry` | Mulberry | a mulberry branch with broad leaves and dark purple mulberries | a half-grown mulberry tree, leafy, no fruit yet | a young mulberry tree in a nursery pot |
| `nasturtium` | Nasturtium | a nasturtium with round leaves and orange and red trumpet flowers | a half-grown nasturtium plant, leafy, before it flowers or crops | a young nasturtium seedling with its first true leaves, in a little soil |
| `onion` | Onion | an onion with a brown-gold bulb, hollow green leaves and roots | a half-grown onion plant, leafy, before it flowers or crops | a young onion seedling with its first true leaves, in a little soil |
| `oregano` | Oregano | a low oregano plant with small round leaves and tiny pink flowers | a half-grown oregano plant, leafy, before it flowers or crops | a young oregano seedling with its first true leaves, in a little soil |
| `parsley` | Parsley | a curly parsley plant with bright green leaves | a half-grown parsley plant, leafy, before it flowers or crops | a young parsley seedling with its first true leaves, in a little soil |
| `passionfruit` | Passionfruit | a passionfruit vine with a white-and-purple flower and a purple passionfruit | a half-grown passionfruit plant, leafy, before it flowers or crops | a young passionfruit seedling with its first true leaves, in a little soil |
| `perennial-basil` | Perennial basil | a perennial basil shrub with purple-tinged leaves and mauve flower spikes | a half-grown perennial basil plant, leafy, before it flowers or crops | a young perennial basil seedling with its first true leaves, in a little soil |
| `potato` | Potato | a potato plant with leaves above and potatoes on the roots below the soil line | a half-grown potato plant, leafy, before it flowers or crops | a young potato seedling with its first true leaves, in a little soil |
| `pumpkin` | Pumpkin | a pumpkin vine with a broad leaf, a curling tendril and a grey-blue pumpkin | a half-grown pumpkin plant, leafy, before it flowers or crops | a young pumpkin seedling with its first true leaves, in a little soil |
| `radish` | Radish | a radish with a round red root, white tip and green leaves | a half-grown radish plant, leafy, before it flowers or crops | a young radish seedling with its first true leaves, in a little soil |
| `rhubarb` | Rhubarb | rhubarb with large crinkled leaves on thick red stalks | a half-grown rhubarb plant, leafy, before it flowers or crops | a young rhubarb seedling with its first true leaves, in a little soil |
| `rockmelon` | Rockmelon | a rockmelon vine with a netted orange-tan melon | a half-grown rockmelon plant, leafy, before it flowers or crops | a young rockmelon seedling with its first true leaves, in a little soil |
| `rosemary` | Rosemary | a rosemary sprig with needle-like leaves and small blue flowers | a half-grown rosemary plant, leafy, before it flowers or crops | a young rosemary seedling with its first true leaves, in a little soil |
| `sage` | Sage | a sage plant with soft grey-green oval leaves | a half-grown sage plant, leafy, before it flowers or crops | a young sage seedling with its first true leaves, in a little soil |
| `silverbeet` | Silverbeet | silverbeet with big glossy dark green leaves on wide white stems | a half-grown silverbeet plant, leafy, before it flowers or crops | a young silverbeet seedling with its first true leaves, in a little soil |
| `snow-peas` | Snow peas | a snow pea vine with tendrils, a white flower and flat green pods | a half-grown snow peas plant, leafy, before it flowers or crops | a young snow peas seedling with its first true leaves, in a little soil |
| `spring-onion` | Spring onion | a bunch of spring onions with white bases, green tops and roots | a half-grown spring onion plant, leafy, before it flowers or crops | a young spring onion seedling with its first true leaves, in a little soil |
| `strawberry` | Strawberry | a strawberry plant with three-part leaves, a white flower and red strawberries | a half-grown strawberry plant, leafy, before it flowers or crops | a young strawberry seedling with its first true leaves, in a little soil |
| `sunflower` | Sunflower | a sunflower with a big yellow flower head on a tall stem | a half-grown sunflower plant, leafy, before it flowers or crops | a young sunflower seedling with its first true leaves, in a little soil |
| `sweet-corn` | Sweet corn | a sweet corn stalk with a cob in its husk and silks | a half-grown sweet corn plant, leafy, before it flowers or crops | a young sweet corn seedling with its first true leaves, in a little soil |
| `sweet-potato` | Sweet potato | a sweet potato vine with heart-shaped leaves and orange tubers below the soil line | a half-grown sweet potato plant, leafy, before it flowers or crops | a young sweet potato seedling with its first true leaves, in a little soil |
| `thyme` | Thyme | a small thyme bush with tiny leaves on woody stems | a half-grown thyme plant, leafy, before it flowers or crops | a young thyme seedling with its first true leaves, in a little soil |
| `tomato` | Tomato | a tomato plant with a truss of red tomatoes and green leaves | a half-grown tomato plant, leafy, before it flowers or crops | a young tomato seedling with its first true leaves, in a little soil |
| `vietnamese-mint` | Vietnamese mint | Vietnamese mint with narrow pointed leaves marked with dark chevrons | a half-grown vietnamese mint plant, leafy, before it flowers or crops | a young vietnamese mint seedling with its first true leaves, in a little soil |
| `warrigal-greens` | Warrigal greens | warrigal greens with thick triangular fleshy leaves on sprawling stems | a half-grown warrigal greens plant, leafy, before it flowers or crops | a young warrigal greens seedling with its first true leaves, in a little soil |
| `zinnia` | Zinnia | zinnias with bright layered flowers in pink and orange | a half-grown zinnia plant, leafy, before it flowers or crops | a young zinnia seedling with its first true leaves, in a little soil |
| `zucchini` | Zucchini | a zucchini plant with large leaves, a yellow flower and a green zucchini | a half-grown zucchini plant, leafy, before it flowers or crops | a young zucchini seedling with its first true leaves, in a little soil |

The 59 ornamental plants (the look-and-feel set) keep their icons for now.

## Where they came from

Record the tool, plan and date for each batch here (the licence depends on the plan the files were made on).

| Batch | Plants | Tool and plan | Date |
|---|---|---|---|
| | | | |

## A note on rights

Generated images may not be protected by copyright in Australia or elsewhere, because no person drew them. That
mostly means others could copy them; it doesn't stop the app using them. The tool's own terms decide whether we may
use them commercially, hence the paid plan.
