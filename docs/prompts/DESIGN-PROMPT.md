# Claude Design prompt: PlantKeeper redesign (three directions)

_Written 14 Dec 2026 from `docs/UX-PLAN.md`. Replaces the 13 Dec draft in the repo (`docs/prompts/DESIGN-SCREENS-PROMPT.md`)._

## Before you send it

1. Attach your **first inspiration image** (the cream, sage and terracotta "Garden Planner" board) and a screenshot each of **plotahead.app** and **grenu.app**. Claude Design can't open links to apps.
2. Attach one screenshot of the **current PlantKeeper garden map** as the "before".
3. Assumptions I made that you can change in the text: the disliked references (the current app's dense, text-led screens; game-style dashboards with characters), and that the typefaces may change from today's Newsreader and Inter.
4. Paste everything below the line.

---

**What I need back:** three design directions for PlantKeeper, an Australian app that teaches beginners to grow food and plans what, where and how much to grow. Each direction is shown on the same seven screens (four at desktop width, three on a phone), so I can choose a direction before the app's screens are rebuilt.

## Business

PlantKeeper is made by Zepira Labs, a one-person Australian studio. It is working software today (web first, React Native), with real data behind it: about 60 food plants with sourced growing facts, planting times worked out from each postcode's own climate, a to-scale garden map with sun and shade by season, daily care jobs, harvest logging, and an estimate of how much of a family's vegetables the garden covers. What competitors don't do, and PlantKeeper does: it starts from **what your family eats** and works out how much to grow, in what, and what to buy. The engine is good; the experience is cluttered. This redesign is the experience.

## Audience

Australian households starting to grow food: renters with a balcony of pots, families with a small backyard, people who have killed plants before. Mostly 25 to 55. They plan on a laptop or tablet on the couch, then use a phone outdoors in bright sun for a minute at a time. They worry about wasting money, getting timing wrong, and not knowing what a job means. They don't want another chore app.

## Objective

A new person gets from "I'd like to grow some of our food" to a believable plan and a shopping list in under ten minutes, without drawing anything if they don't want to. Each day after that, they know within five seconds what to do in the garden and why.

## The feeling

- **Calm.** One clear thing at a time. Nothing shouts; nothing counts streaks.
- **Uncluttered.** Space is part of the design. A screen shows what's needed now and hides the rest one tap away.
- **A little whimsical.** Small delights that belong to a garden: plants that visibly grow through the months, a seasonal touch, a light moment in an empty state. Never childish, never a game.

## Visual territory

The references share a warm cream paper ground with white or near-white cards that have soft, consistent corners and almost no shadow. Colour is muted and natural: sage and deeper leaf greens do the work, terracotta and peach appear as accents, and colour sits in the content (plants, beds, calendar bars) rather than in the frame. Headings are a warm serif at generous size against small, quiet sans-serif labels, with strong scale contrast. Plants appear as botanical illustrations in the tradition of printed plates: accurate, hand-drawn, on a plain ground. Layouts are airy, with wide margins and a few large elements per view; calendars and timelines use pale tinted bars instead of saturated blocks. The garden itself is a calm top-down drawing with a fine grid, the most detailed thing on the page. Plot Ahead adds a clean, tool-like canvas with spacing circles and an illustrated view of the garden through the season; Grenu adds a month slider that changes the whole garden and three short lists for each month.

All three directions live in this territory as three interpretations of it, not three layouts of one design. Each has its own device, palette within the territory, and type pairing. The reference image owns organic blob shapes and faint leaf line-art at the page edges: **don't reuse those** as a device.

## The seven screens (same content in every direction)

Use this sample household throughout: two adults and two children in Melbourne (postcode 3175), late spring, growing mostly in pots on a paved courtyard with one raised bed. All figures below are placeholders.

**Desktop, 1440**

1. **Home.** A greeting and one season line ("Late spring: warm days, the last cold nights are behind you"). The focus is **Today's jobs**: "Water the balcony pots", "Tie in the tomatoes", "Sow a second row of lettuce", each with a one-line why, a tick, snooze and a how-to link. Beside it: **Ready to pick** (cherry tomatoes, basil, silverbeet) with one-tap weighing. Quiet tiles: picked so far 18.4 kg; saved about A$142; "your garden covers about 12% of your vegetables". The week ahead as a short strip. One beginner tip. Navigation to five places: Home, Garden, Grow, Shed, Learn.
2. **Garden, plan view.** A to-scale top-down courtyard: house wall on the north side, a fence, a lemon tree, one raised bed (1.2 × 2.4 m) and a **pot area** called "Courtyard" holding 14 pots in tidy rows, some with two or three herbs sharing a pot. A docked **tray** of plants with counts ("Tomato 2 of 3 placed"). Show the moment a basil plant is being dragged: the bed and each pot light up with a fit and a few words ("8 h sun, room for 3"; "too shady in winter"; "pot too small"), a spacing circle follows the cursor, and **snapping guides** show alignment to a neighbour and equal spacing. Tools: single plant, row, fill, patch, Arrange for me. A date control for stepping through the year. A quiet plan-health strip ("2 things to check"). A switch to Picture view.
3. **Garden, picture view.** The same courtyard as a picture, with plants drawn at their size for the chosen month. A **month slider** with play. Under or beside it, three short lists for that month: **To do, To pick, In flower**. A sun control showing where shade falls at 3 pm in that season, and each bed's sun hours. Whether this is an illustrated oblique drawing or 3D is yours to propose per direction; it must feel possible on a phone.
4. **What you need, with the shed list.** The result of "Tell me what I need": the family ticked tomatoes, salad leaves, herbs, zucchini, strawberries and lemons and chose "about half of what we eat". The app proposes: 14 pots (6 × 30 cm, 5 × 40 cm, 3 × 50 cm) and one 1.2 × 2.4 m raised bed, each line saying what goes in it and why; a control that trades ambition against space ("Fits a 3 m courtyard"); a **Make my garden** button; and the generated **shed list**: pots by size, 310 L of potting mix, seedlings and seeds by planting date, stakes and ties, with "already have it" ticks and a rough total.

**Phone, 375**

5. **Home.** The same content reorganised for one hand: today's jobs first, ready to pick with weighing next, tiles after.
6. **Plant page** (tomato). A botanical illustration; "Plant now until early summer" for this postcode; beginner score; what it needs (sun, water, pot size); care steps; common mistakes; a pests and problems row; an honest "Unverified data" label with sources; "Add to my garden".
7. **Shed list in the shop.** The shopping list grouped by aisle (pots, potting mix, seedlings, seeds, supports), large tick targets, quantities, a running total, and what's still needed for this month's planting.

**Also, small and once only (not per direction):** rough wireframe-level sketches of four more screens so I can see they fit the system you'd build: (a) **Site map from an image**: an uploaded floor plan beside Claude's proposed outline of house, fences, trees and beds, with "set the scale" and accept or fix per shape; (b) **What's wrong with my plant?** result; (c) **Savings and costs**; (d) **Meal ideas from what's ripe**.

## The three directions

Fixed across all three: business, audience, objective, the screens and their content, the territory, the standards below. Varying: signature device, palette, type pairing, structure, illustration treatment, density.

**Direction A — Specimen**
Argument: the plant is the hero; everything else is a quiet mount for it.
Device: a **specimen label**: a small typeset tag with a hairline rule, as on a herbarium sheet. Used (1) large, as the caption block for hero illustrations on the plant page and Home; (2) on the garden canvas as the labels for beds, pot areas and fit messages; (3) small, as the form of chips, counts and the "Unverified data" mark.
Palette: cream paper ground, white mounts, ink green for type, sage for surfaces, one terracotta accent used sparingly.
Type: an old-style book serif for headings with a plain, narrow-ish humanist sans for labels.
Structure: generous margins; illustrations sit on the paper, not in boxes; cards are few and large.
Illustration: fine ink line with flat watercolour washes, whole plant with fruit, on plain paper.
Density: generous.

**Direction B — Sun path**
Argument: a garden is about light and time, so the app is organised around the sun and the year.
Device: a **sun arc**: a thin curved line with a small disc, arcing through the **north** (southern hemisphere). Used (1) large, as the month slider and time-of-day control in Picture view; (2) at medium scale on Home as the season line and week strip; (3) small, as the sun-hours mark on every bed, pot and plant, and as progress in lists.
Palette: lighter and cooler than A: near-white ground, pale sage surfaces, deep leaf green type, a warm ochre for sunlight and a soft blue-grey for shade.
Type: a soft, modern grotesque for headings with a serif italic kept for single words of emphasis.
Structure: the garden is present on every main screen (a strip of the picture view heads Home); panels float over the canvas instead of sitting in columns.
Illustration: cleaner, flatter botanical drawings with minimal line, sized to sit well on the canvas.
Density: medium; tool-like on the canvas, airy elsewhere.

**Direction C — Almanac** (this one pushes further than the brief requires; take a real position)
Argument: the app is a living almanac page for your own garden, and it changes with the season.
Device: a **soil line**: a single horizon that things grow up from. Used (1) large, across the top of Home, where the household's own plants stand along the line at this month's size, roots faintly below; (2) as the baseline of the month slider and the year chart, with crops rising and falling along it; (3) small, as sprouting progress marks, dividers, and gentle empty states.
Palette: **shifts with the season** inside the territory: late spring is fresh sage and peach; show a small swatch row for summer (terracotta, straw), autumn (rust, olive) and winter (grey-green, plum).
Type: a characterful display serif used large for dates, months and numbers, with a quiet sans for everything functional.
Structure: Home reads like a page for today (big date, season, jobs as a short list); the canvas and lists stay practical.
Illustration: looser, hand-drawn plates with visible brush texture; propose, if it earns its place, one small recurring garden creature as a mascot used only in empty states and celebrations.
Density: generous on Home, medium elsewhere.

## Typography standards

- Never Inter, Poppins, Montserrat, Roboto, Open Sans, Lato, Raleway, Nunito or Source Sans. (The live app uses Newsreader and Inter; both may change.)
- For each direction name three candidate faces per role, with Google Fonts fallbacks.
- Two families at most. Scale contrast at least 5× between the largest heading and body. Body 17 px minimum on the phone; people read outdoors. Tap targets 44 px.

## Imagery

- Plants are **botanical illustrations**, never photographs, on the canvas, in lists and on plant pages. Final artwork will be commissioned in one style, so for each direction write a short **illustrator's brief**: line, colour, texture, viewpoint, what stages to draw (seedling, full growth, fruiting), and the size it must read at (24 px in a tray, 64 px on the canvas, 400 px on a plant page).
- As placeholders use real public-domain botanical plates (Wikimedia Commons, Biodiversity Heritage Library) or your own drawings in the direction's style. Never grey boxes, emoji, or vegetables with faces.
- Photographs appear only where a real photo is the content: the user's own journal and diagnosis photos, and Learn lessons. Use real placeholder photos of Australian backyard and balcony food gardens. No northern-hemisphere seasonal cues.

## Protected zones

On the garden canvas, in both views, these must never be covered by the tray, a panel, a sheet, the device, or each other, at 1440 or 375: plant spacing circles, bed and pot labels, the fit messages shown while dragging, and the snapping guides. On plant pages, the illustration's identifying parts (fruit, flower, leaf shape) must not be cropped or overlapped by text or badges. In any photograph containing a person, the face and the area within about 15% of the image height around it are protected, as is a hand holding a plant or tool.

Before returning anything, state for each direction and each width where the device sits relative to these, and confirm they are clear. If a device instance can't clear them, move it or drop that instance and say which you chose.

## Common failures: do not produce these

- **Mixed corner radii on one element.** Buttons use a single radius value across all four corners. If a button includes a circular badge or icon container, the badge diameter equals the button height and the button's radius equals half its height, so the two forms read as one object. Never mix a rounded end with a square end on the same element.
- A phone layout that stacks the desktop columns. The canvas needs a bottom sheet tray on the phone and a docked panel on the desktop; Home reorders by importance.
- Category furniture: streak flames, badges and levels, cartoon vegetables with faces, an "AI assistant" chat bubble, three-icon feature rows, a dashboard of six equal stat tiles.
- A canvas that looks like CAD software: toolbars of tiny unlabelled icons, rulers everywhere, property panels. Tools have words.
- Colour as the only signal. Good, check and won't-fit states on beds and pots carry words and a shape as well.
- The "Unverified data" label as a warning triangle or as fine print. It should read as honest and unalarming.
- Text over illustrations or photos with no ground behind it.
- Type too small for outdoor phone reading; spacing off the scale; elements grazing the screen edge.
- Decoration that crowds the content. The whimsy lives in the plants and the device, not in ornaments around the frame.

## References

Attached: (1) the cream, sage and terracotta planner board: take its paper ground, restraint, serif headings, pale calendar bars and botanical plant cards; not its blob shapes or leaf line-art. (2) Plot Ahead: take the clean canvas, spacing circles, planting tools and the illustrated growth view. (3) Grenu: take the month slider that changes the whole garden, the three monthly lists, and starting from a real plot. (4) The current PlantKeeper garden map, as the "before": it works, but nothing snaps visibly, pots are added one at a time, and planting happens across several screens.

Disliked: the current app's dense, text-led screens; and game-style dashboards with characters and collectible tiles, which are charming but wrong for a tool people need to trust.

## Constraints

- Australian English and Australian plant names (capsicum, zucchini, silverbeet, rockmelon).
- Southern hemisphere: the sun is in the north, so shadows fall south and tall plants go on the south side. Seasons are reversed. Planting advice is worded from the postcode ("now until early summer"); month names appear only on the calendar and slider.
- Metric: centimetres and metres, grams and kilograms, litres. Money in A$.
- Accessibility: WCAG 2.2 AA throughout; state every colour as hex with its role and its contrast ratio against the surface behind it.
- It's a React Native app that also runs on the web: nothing may depend on hover, and every drag has a tap alternative.
- Honesty: invent no facts, reviews or testimonials. Every number above is a placeholder; list all placeholders at the end.
- Don't copy any reference's artwork, wording or logo, and no existing characters.

## Presentation format

One artefact with two views, using toggles in the Tweaks panel:

| Toggle | Default | Contains |
|---|---|---|
| `showSpecs` | Off | Hex values, font names, sizes, spacing, device geometry, ratios, the illustrator's brief |
| `showMobile` | On | The 375 screens |
| `showPalettes` | On | The palette switcher |

Per direction, in the default view: a full-width divider with the letter and name; one plain sentence describing it (no colour or typeface names); the four desktop screens at 1440; the three phone screens at 375 in device-width frames; the palette options. No annotations or rationale paragraphs.

Palette switcher: give each direction three palettes as clickable swatch trios beneath it. Implement by swapping CSS custom property values on a wrapper, not by duplicating markup. Each palette keeps the same roles (dark, accent, tint, ground). All must pass AA in every text pairing. Label them in plain words ("Warmer", "Cooler", "Higher contrast"). Palette 1 is the recommended one and loads by default. Switching affects only that direction. For Direction C the switcher is the four seasons.

PDF-ready: artboard width 1600 px; each direction starts a new page; no image or card splits across pages; nothing relies on hover or scroll; backgrounds print; nothing in the outer 40 px. A cover block (PlantKeeper, redesign, date, "three directions") and a closing block with the four small sketches.

## Deliverable

Three directions, one per mini-brief above, each on the seven screens, plus the four small sketches once. These are not full flows: I'm choosing a direction.

Per direction, in the studio view only:
- Colour and type, hex and font names
- The device and its three instances
- How the phone reorganises each desktop idea
- The illustrator's brief, and what each placeholder stands in for
- Your recommendation for Picture view (illustrated or 3D) and why
- Confirmation that the protected zones are clear at both widths

Before starting, raise anything genuinely ambiguous.

## Final checks

1. Would this work for another garden app with the logo swapped? If so, push the device.
2. Can each direction be described without "layout", "split", "stacked" or "overlaid"?
3. Any element with mixed corner radii?
4. Is anything covering a spacing circle, label, fit message or guide on the canvas at either width?
5. Is the sun in the north everywhere it appears?
