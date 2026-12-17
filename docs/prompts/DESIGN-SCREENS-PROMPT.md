# Claude Design prompt: PlantKeeper's new screens (draft)

_Superseded on 14 Dec 2026 by `docs/prompts/DESIGN-PROMPT.md` and `docs/UX-PLAN.md`._

_Drafted 13 Dec 2026 with the design-brief-to-prompt method, for HQ task "Write the Claude Design prompt for the new screens". **Not ready to send:** three inputs only Alana can give are marked **NEEDED**. Fill them, then run it in Claude Design._

---

## NEEDED before sending

1. **Liked references (2–3), with what specifically works in each.** PLAN names two models: the Garden Planner artifact (look and planning logic) and Planta (the care and teaching loop). Attach screenshots of each (Claude Design can't open the artifact or a phone app from a name), and say what you like: e.g. Planta's task cards and plant photos? The Garden Planner's paper ground and plant tiles?
2. **One disliked reference, with why.** For example, a garden app that feels like a spreadsheet, or one that feels like a game.
3. **Three words for the feel**, a sentence each.
4. **A typeface decision.** The house system (`src/ui/theme.ts`) uses Newsreader for headings and **Inter** for everything else. The studio's prompt standards ban Inter as a default. Either keep Inter (it's the live app's face; say so in the prompt and drop it from the banned list for this project) or let the directions propose a body face.

---

## The prompt

**What I need back:** three design directions for a beginner food-garden app (phone first, web too), each shown on the same five key screens, so I can choose a direction before the screens are rebuilt.

### Business

PlantKeeper is an Australian app that teaches beginners to grow food and plans their year from their postcode's own climate. It's built by Zepira Labs, a small studio. It is working software today (web, Expo and React Native), with real data: about 56 food plants with sourced growing facts, planting windows worked out per postcode, a to-scale garden map, beds you plant into, daily care jobs, harvest logging and a "feed my family" estimate. The redesign is about clarity and warmth, not new features.

### Audience

Australian households starting a food garden: renters with pots, families with a backyard bed or two, and people who've tried and killed things before. Mostly 25–55, on a phone, outdoors or in a short break. They worry about getting the timing wrong, wasting money on seedlings that die, and not knowing what a job means ("pinch out", "side dress"). Some read small text in bright sun.

### Objective

A beginner opens the app, knows within five seconds what to do in the garden today and why, and can put a new plant in the right bed in under a minute. Success: they come back next week, and something gets harvested.

### The feeling

**NEEDED: three words, a sentence each.** (Candidates from the plan's wording, to accept or replace: calm, practical, encouraging.)

### Visual territory

**NEEDED: one paragraph naming the territory in mechanisms, written after looking at the references.** What's already decided and stays across all three directions (PLAN §3): a neutral paper ground (#F2F2F0) with white cards; a serif for big headings (Newsreader today); each plant has its own muted colour tile, which carries meaning across screens; the garden map sits on a soft sage ground (#E4EAE3) with a fine grid; one leaf-green filled button per view (#2F6F4E). The colour on the page belongs to the content (plants, beds, the year), not to the chrome.

All three directions live in this territory, as three interpretations of it rather than three layouts of one design. Each has its own device, palette within the territory, and type pairing.

### The screens (the same five in every direction)

1. **Today:** the jobs due today (water, feed, plant out, pick), each with a one-line how and a tick; "ready to pick" with quick harvest logging (+ 450 g); a short note field for the journal. Empty state: "nothing due today".
2. **Garden map with Plant your beds:** the whole yard to scale (house, fences, trees, beds, pots). A tray of the plants the person chose, each with a count of how many are in ("Tomato 1/3"). One plant is picked up, and every bed shows how well it suits it: green (good, with a reason such as "8 h sun, room for 3"), amber ("too shady in winter") or grey ("pot too small"). Fill my beds and Undo are present.
3. **Bed editor:** one bed to scale, plants as spacing circles (and small crops as patches), a date stepper, a plan-health list ("Basil is next to rue"), Auto-arrange.
4. **Plant page:** name, a "plant here" line from the postcode (e.g. "mid spring to early summer"), for-beginners score, common mistakes, care steps with how-to links, pests and problems, sources and an "unverified data" label.
5. **Feed my family:** how much of the family's vegetables the garden covers, week by week through the year (fed vs spare), and two or three suggestions.

Also show the welcome questionnaire's first step (postcode) at 375 only, as a small extra.

### The three directions

**NEEDED, after the references: the variation matrix.** Fixed across all three: business, audience, objective, the five screens and their content, the decided territory, craft standards. Varying per direction: signature device, palette within the territory, type pairing, structure, imagery treatment, density.

Direction A — [name]: argument / device (three instances) / palette / type / structure / imagery / density.
Direction B — [name]: …
Direction C — [name]: this one pushes further than the brief. Take a real position.

Ideas for devices to consider (not prescriptions): the plant colour tile as a recurring mark; a sun-arc line (the southern sun to the north) used in the map, the plant page's sun note and section dividers; a soil-line horizon that the beds and cards sit on.

### Typography standards

**NEEDED: the Inter decision (see above).** Otherwise: two families at most; scale contrast at least 5× between the largest heading and body; body 17 px minimum on the phone (people read outdoors); every tap target at least 44 px.

### Imagery

Plants are drawn as simple colour tiles and glyphs, not photos, on the map and in lists. Where a direction uses photography (Today, the plant page, Learn), use real placeholder photographs (Unsplash) of Australian backyard food gardens: raised timber beds, pots on a balcony, hands with seedlings. Never grey boxes. Note what each real shot must show and its crop. No northern-hemisphere seasonal cues (snow, autumn leaves in the wrong season).

### Protected zones

In any photograph containing a person, the face and the area within about 15% of the image height around it are protected: no device instance, panel, badge or text may overlap it, or a hand holding a plant or tool. On the map and bed editor, plant circles, bed labels and the fit labels (green, amber, grey) must not be covered by the tray, sheets or the device at 375. Before returning, state for each direction and each breakpoint where the device sits and confirm these are clear.

### Common failures: do not produce these

- **Mixed corner radii on one element.** Buttons use a single radius on all four corners. If a button carries a circular badge or icon container, the badge diameter equals the button height and the button's radius is half its height, so the two read as one object. Never a rounded end meeting a square end.
- Text over busy photography with no scrim.
- Mobile that stacks the desktop columns rather than reorganising (the map and bed editor need a bottom sheet on the phone and a side panel on the web).
- Category furniture: three-icon feature rows, gamified streak flames, cartoon vegetables with faces, "AI assistant" bubbles.
- Type too small for outdoor phone reading.
- The "unverified data" label as an afterthought: design it so it reads as honest, not as a warning.
- Spacing off the scale; elements grazing the screen edge.
- Colour as the only signal: the green, amber and grey bed fits also need their words.

### References

**NEEDED: URLs or attached screenshots, each with the mechanisms that work.**

### Constraints

- Australian English and Australian plant names (capsicum, zucchini, silverbeet).
- Southern hemisphere: the sun is to the north; seasons are reversed. No month names on planting advice (timing comes from the postcode).
- Accessibility: WCAG 2.2 AA throughout, every colour stated with its role and contrast ratio against its surface.
- It's a React Native app: no hover-only interactions; drag must have a tap alternative.
- Honesty: invent no facts, statistics, reviews or testimonials. Mark placeholder numbers and list them at the end.

### Presentation format

Studio-only spec behind a `showSpecs` toggle (off by default): hex, fonts, sizes, spacing, device geometry, ratios. `showMobile` (on): the 375 compositions. Per direction: a full-width divider with the letter and name; one plain-language sentence; the five screens at 375 in device frames; Today and the garden map also at 1440. Palette switcher: three palettes per direction within the territory, by swapping CSS custom properties, all passing AA, labelled in plain words ("Warmer", "Cooler", "Higher contrast"). PDF-ready: 1600 px artboard, each direction on a new page, nothing relying on hover.

### Deliverable

Three directions, the five screens each, at 375 (and 1440 for Today and the map). Not full flows: I'm choosing a direction. In the studio view only: colour and type values, the device and its three instances, how the phone layout reorganises for the web, what each placeholder stands for, and the protected-zone confirmation. Before starting, raise anything genuinely ambiguous.

### Final checks

1. Would this work for another garden app with the logo swapped? If so, push the device.
2. Can each direction be described without "layout", "split", "stacked" or "overlaid"?
3. Any element with mixed corner radii?
4. Is anything covered on the map or bed editor at 375?
