# ADR 0010: Starting a crop only while the days are getting shorter

- **Status:** accepted, 13 Dec 2026
- **Follows:** ADR 0001 (climate rules on each plant), ADR 0009. **Changes:** the planting engine (`src/domain/windows.ts`).

## Context

The engine picks planting weeks from each postcode's temperatures: warm enough to sow (`sowMin`), not too hot to grow (`growMax`), frost and humidity. Onions came out as "plant all year" in Melbourne. Sources say onions are started as the weather cools: in Queensland from late summer into autumn, in the south through autumn and winter. A late, warm sowing bulbs too soon and stays small, because warmth and lengthening days set bulbing off (Queensland DAF's onion crop summary). Cold, not heat, makes large plants bolt, and crops mature into warm weather.

A lower `growMax` was tried: 24 °C gives Melbourne a good autumn-to-winter season but makes Brisbane, Cairns, Lismore and the Lockyer Valley "not suited", which contradicts the Lockyer's real crop. No temperature limit gives both. What separates a good start from a bad one is whether the days are getting shorter or longer.

## Decision

- A new optional climate rule, **`sowWhile: "days-shortening"`**: the crop may only be **started** from the longest day until **56 days after the shortest day**, worked out from the postcode's latitude (southern solstices about day 355 and day 172; swapped north of the equator). Growth after the start isn't limited by it.
- The 8-week tail after the shortest day is our reading of the southern winter sowings; it's logged in DATA-GAPS as an assumption to check.
- Plant records still never name months: the rule is a day-length fact, and the weeks come from the latitude.
- Onion uses it. Garlic doesn't (it's planted from cloves on a cold cue, and no source asked for it).

## Consequences

- Onion's window in Melbourne becomes autumn to late winter; Brisbane keeps its season.
- `climate.dayLength` (short-day, intermediate) still only drives the variety advice on the plant page (`src/domain/dayLength.ts`).
- Other day-length crops (some brassicas, spinach) could use the same rule later, each with a source.

## Update, 14 Dec 2026: starting while it cools (garlic)

Garlic's rules (`sowMin` 5, `growMax` 28) let it start in any week in Melbourne. A summer start in a mild place passes every temperature test, but sources say garlic needs a cool growing season and late plantings give smaller bulbs. The days-shortening rule alone doesn't help, because the days shorten from the longest day in early summer.

- A second value for the same rule: **`sowWhile: "cooling"`**. The crop may only be started from the start of the postcode's own autumn (the week after its 13 warmest weeks, as in `seasons.ts`) until 56 days after the shortest day. Like the days-shortening rule, it limits starts, not growth.
- Garlic uses it, citing the Queensland DAF garlic crop summary (CC BY 3.0 AU: autumn planting, a cool growing season, later plantings give smaller bulbs), Sustainable Gardening Australia and ABC Gardening Australia (early autumn in cool areas to early winter in warm ones).
- Result: Melbourne and Hobart start garlic from early autumn into mid-winter; Brisbane in autumn (its warm weeks still rule out the rest). Never in spring or summer.
- The 56-day tail is the same assumption as onion's, logged in DATA-GAPS.
