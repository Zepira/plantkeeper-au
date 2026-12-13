# Reference calendar

An independent table of when published Australian sources say to sow or plant out each plant in eleven reference cities. It exists to test the planting-window engine (`docs/PLAN.md` §6a.4): the engine must agree within two weeks, and any disagreement is logged as a gap for a person to check, never quietly "fixed" in either direction.

The data is in `data/reference-calendar.json`. Every value is a fact taken from a cited source and written in our own words and layout; no source's table or text is copied. All of it is a draft that a person has not yet checked.

## How the months were chosen

- Months are calendar months in the southern hemisphere, exactly as each source publishes them.
- Where a source separates sowing from planting out, seedling crops (tomato, capsicum and similar) use the planting-out months. The `action` field says which.
- When sources disagree: with three or more sources, we keep the months that more than half name. With two, we keep the more local one (city, then region, then climate zone), or the months both share if they are equally local. Every source read is listed against the entry, including the ones outvoted, and the note gives their months.
- Sustainable Gardening Australia's monthly guides are loose prose, so we use them only where nothing else covers a plant.
- Climate zones are the five zones of ABC Gardening Australia's Vegie Guide. Each city's zone is our own mapping from ABC's zone map and should be checked.

Basis: **city** = written for that city; **region** = written for its region or state; **zone** = a climate-zone guide.

## Darwin (0800), tropical zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Apr-Jul | region | NT IS4 calendar; NT tomato page (late Apr-Jul); ABC tropical |
| capsicum | Apr-Jul | region | NT IS4 calendar |
| lettuce | Apr-Jul | region | NT IS4 calendar |
| carrot | Apr-Jun | region | NT IS4 calendar |
| cucumber | Apr-Jul | region | NT IS4 calendar |
| beans (bush) | Apr-Jun | region | NT IS4 calendar |
| zucchini | Apr-Jul | region | NT IS4 calendar |
| radish | Apr-Jul | region | NT IS4 calendar |
| basil | all year | region | NT IS4 calendar |
| coriander | Apr-Jun | region | NT IS4 calendar |
| mint | Apr-Jun | region | NT IS4 calendar |
| parsley | Apr-Jun | region | NT IS4 calendar |
| chives | Aug-Apr | zone | ABC tropical |
| sunflower | all year | zone | ABC tropical |

No source found: French marigold, zinnia, nasturtium, cosmos, lavender.

## Cairns (4870), tropical zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Feb-Aug | zone | HWQld tropical; ABC tropical |
| capsicum | all year | zone | ABC tropical |
| lettuce | Feb-Nov | zone | HWQld tropical; ABC tropical |
| carrot | Feb-Nov | zone | ABC tropical |
| cucumber | Feb-Sep | zone | ABC tropical |
| beans (bush) | all year | zone | ABC tropical |
| zucchini | Feb-Sep | zone | ABC tropical |
| radish | all year | zone | HWQld tropical; ABC tropical |
| basil | Jun-Jan | zone | HWQld tropical; ABC tropical |
| coriander | Apr-Sep | zone | ABC tropical |
| parsley | Apr-May | zone | HWQld tropical; ABC tropical |
| chives | Aug-Apr | zone | ABC tropical |
| sunflower | all year | zone | ABC tropical |
| nasturtium | Feb-Sep | zone | HWQld tropical |

No source found: mint, French marigold, zinnia, cosmos, lavender.

## Brisbane (4000), subtropical zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Aug-Apr | zone | HWQld subtropical; ABC subtropical |
| capsicum | Aug-Mar | zone | ABC subtropical |
| lettuce | all year | zone | HWQld subtropical; ABC subtropical |
| carrot | Feb-Nov | zone | ABC subtropical |
| cucumber | Aug-Mar | zone | ABC subtropical |
| beans (bush) | Aug-Apr | zone | ABC subtropical |
| zucchini | Aug-Mar | zone | ABC subtropical |
| radish | all year | zone | HWQld subtropical; ABC subtropical |
| basil | Aug-Jan | zone | HWQld subtropical; ABC subtropical |
| coriander | Sep-Dec | zone | ABC subtropical |
| parsley | Mar-May | zone | HWQld subtropical; ABC subtropical |
| chives | Aug-Apr | zone | ABC subtropical |
| sunflower | Aug-Apr | zone | ABC subtropical |
| nasturtium | Feb-Sep | zone | HWQld subtropical |

No source found: mint, French marigold, zinnia, cosmos, lavender.

## Lismore (2480), subtropical zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Aug-Apr | zone | ABC subtropical |
| capsicum | Aug-Mar | zone | ABC subtropical |
| lettuce | all year | zone | ABC subtropical |
| carrot | Feb-Nov | zone | ABC subtropical |
| cucumber | Aug-Mar | zone | ABC subtropical |
| beans (bush) | Aug-Apr | zone | ABC subtropical |
| zucchini | Aug-Mar | zone | ABC subtropical |
| radish | all year | zone | ABC subtropical |
| basil | Aug-Jan | zone | ABC subtropical |
| coriander | Sep-Dec | zone | ABC subtropical |
| parsley | Feb-May | zone | ABC subtropical |
| chives | Aug-Apr | zone | ABC subtropical |
| sunflower | Aug-Apr | zone | ABC subtropical |

No source found: mint, French marigold, zinnia, nasturtium, cosmos, lavender.

## Sydney (2000), temperate zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Aug-Dec | city | Ryde (Sydney region) |
| capsicum | Aug-Dec | city | Ryde (Sydney region) |
| lettuce | all year | city | Ryde (Sydney region) |
| carrot | Dec-Apr | city | Ryde (Sydney region) |
| cucumber | Sep-Feb | city | Ryde (Sydney region) |
| beans (bush) | Sep-Feb | city | Ryde (Sydney region) |
| zucchini | Sep-Jan | city | Ryde (Sydney region) |
| radish | all year | city | Ryde (Sydney region) |
| basil | Sep-Dec | city | Ryde (Sydney region) |
| coriander | Mar-Apr, Aug-Nov | city | Ryde (Sydney region) |
| parsley | Aug-May | city | Ryde (Sydney region) |
| chives | Sep-Mar | city | Ryde (Sydney region) |
| French marigold | Jul-Dec | city | Ryde (Sydney region) |
| sunflower | Aug-Dec | city | Ryde (Sydney region) |
| nasturtium | Aug-Feb | city | Ryde (Sydney region) |
| lavender | Sep-Nov | city | Ryde (Sydney region) |

No source found: mint, zinnia, cosmos.

## Canberra (2600), cool zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Nov-Jan | city | COGS (community group) |
| capsicum | Nov | city | COGS (community group) |
| lettuce | Aug-May | city | COGS (community group) |
| carrot | Sep-Feb | city | COGS (community group) |
| cucumber | Sep-Jan | city | COGS (community group) |
| beans (bush) | Oct-Nov | city | COGS (community group) |
| zucchini | Sep-Nov | city | COGS (community group) |
| radish | Sep-Feb | city | COGS (community group) |
| basil | Sep-Jan | zone | ABC cool |
| coriander | Mar-May, Jul, Sep | zone | SGA cool |
| mint | Mar-Apr, Oct-Jan | zone | SGA cool |
| parsley | Sep-Mar | zone | ABC cool |
| chives | Sep-Apr | zone | ABC cool |
| French marigold | Oct-Dec | zone | SGA cool |
| sunflower | Nov-Dec | zone | ABC cool |

No source found: zinnia, nasturtium, cosmos, lavender.

## Melbourne (3000), temperate zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Sep-Dec | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| capsicum | Sep-Dec | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| lettuce | all year | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| carrot | Sep-Apr | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| cucumber | Sep-Jan | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| beans (bush) | Sep-Feb | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| zucchini | Sep-Dec | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| radish | all year | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| basil | Sep-Jan | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| coriander | Mar, Sep-Nov | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| mint | Mar, Sep | city | Darebin |
| parsley | Sep-May | city | Darebin; Home Harvest (NE Melbourne); Yarra Ranges (outer east, cooler hills); ABC temperate |
| chives | Sep-May | city | Darebin; Yarra Ranges (outer east, cooler hills); ABC temperate |
| French marigold | Oct-Jun | zone | SGA temperate |
| sunflower | Aug-Jan | city | Darebin; Yarra Ranges (outer east, cooler hills); ABC temperate |
| nasturtium | Mar-May, Sep-Nov | city | Darebin |

No source found: zinnia, cosmos, lavender.

## Hobart (7000), cool zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Oct-Jan | city | Cundall (Tasmania); City of Hobart (plant out after Show Day, late Oct); ABC cool |
| capsicum | Nov-Jan | region | Cundall (Tasmania) |
| lettuce | Aug-May | region | Cundall (Tasmania) |
| carrot | Sep-Mar | region | Cundall (Tasmania) |
| cucumber | Nov-Jan | region | Cundall (Tasmania) |
| beans (bush) | Oct-Dec | region | Cundall (Tasmania) |
| zucchini | Oct-Dec | region | Cundall (Tasmania) |
| radish | Nov-Dec | region | Cundall (Tasmania) |
| basil | Sep-Jan | zone | ABC cool |
| coriander | Mar-May, Jul, Sep | zone | SGA cool |
| mint | Mar-Apr, Oct-Jan | zone | SGA cool |
| parsley | Sep-Mar | zone | ABC cool |
| chives | Mar, May-Jun, Aug-Oct | region | Cundall (Tasmania) |
| French marigold | Oct-Dec | zone | SGA cool |
| sunflower | Nov-Dec | zone | ABC cool |

No source found: zinnia, nasturtium, cosmos, lavender.

## Adelaide (5000), temperate zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Jul-Jan | city | Green Adelaide (Adelaide plains) |
| capsicum | Aug-Dec | city | Green Adelaide (Adelaide plains) |
| lettuce | all year | city | Green Adelaide (Adelaide plains) |
| carrot | Oct-Mar | city | Green Adelaide (Adelaide plains) |
| cucumber | Sep-Jan | city | Green Adelaide (Adelaide plains) |
| beans (bush) | all year | city | Green Adelaide (Adelaide plains) |
| zucchini | Sep-Dec | city | Green Adelaide (Adelaide plains) |
| radish | all year | city | Green Adelaide (Adelaide plains) |
| basil | Sep-Feb | city | Green Adelaide (Adelaide plains) |
| coriander | Mar-May, Aug-Nov | city | Green Adelaide (Adelaide plains) |
| mint | Sep-Mar | city | Green Adelaide (Adelaide plains) |
| parsley | Jul-Dec | city | Green Adelaide (Adelaide plains) |
| chives | Sep-Apr | city | Green Adelaide (Adelaide plains) |
| French marigold | Oct-Jun | zone | SGA temperate |
| sunflower | Oct-Feb | zone | ABC temperate |
| nasturtium | Oct-Apr | zone | SGA temperate |

No source found: zinnia, cosmos, lavender.

## Perth (6000), temperate zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | Aug-Feb | city | WasteSorted (Perth) |
| capsicum | Sep-Jan | city | WasteSorted (Perth) |
| lettuce | all year | city | WasteSorted (Perth) |
| carrot | all year | city | WasteSorted (Perth) |
| cucumber | Aug-Jan | city | WasteSorted (Perth) |
| beans (bush) | Aug-Mar | city | WasteSorted (Perth) |
| zucchini | Aug-Mar | city | WasteSorted (Perth) |
| radish | all year | city | WasteSorted (Perth) |
| basil | Feb-May, Sep-Oct | city | WasteSorted (Perth) |
| coriander | Apr-Aug, Oct | city | WasteSorted (Perth) |
| mint | Sep | city | WasteSorted (Perth) |
| parsley | Mar-Oct | city | WasteSorted (Perth) |
| chives | Feb-Oct | city | WasteSorted (Perth) |
| French marigold | Oct-Jun | zone | SGA temperate |
| sunflower | Oct-Feb | zone | ABC temperate |
| nasturtium | Oct-Apr | zone | SGA temperate |

No source found: zinnia, cosmos, lavender.

## Alice Springs (0870), arid zone

| Plant | Months | Basis | Source |
|---|---|---|---|
| tomato | all year | zone | ABC arid |
| capsicum | all year | zone | ABC arid |
| lettuce | all year | zone | ABC arid |
| carrot | Feb-Oct | zone | ABC arid |
| cucumber | Aug-Mar | zone | ABC arid |
| beans (bush) | Feb-Dec | zone | ABC arid |
| zucchini | Aug-Mar | zone | ABC arid |
| radish | all year | zone | ABC arid |
| basil | Mar, Aug-Jan | zone | ABC arid |
| coriander | Mar, Sep-Dec | zone | ABC arid |
| parsley | Feb-May | zone | ABC arid |
| chives | Jul-Apr | zone | ABC arid |
| sunflower | Sep-Apr | zone | ABC arid |

No source found: mint, French marigold, zinnia, nasturtium, cosmos, lavender.

## Sources

Read on 12 December 2026. Licence notes are in `data/sources.json`.

- Vegetable Sowing Calendar for Darwin & Katherine Regions (IS4, 2005). Northern Territory Government. <https://daf.nt.gov.au/__data/assets/pdf_file/0003/228090/is4_vegetable_calendar_darwin_katherine_08.pdf>
- Tomatoes (Growing fruit and vegetables at home). Northern Territory Government. <https://nt.gov.au/environment/home-gardens/growing-vegetables-at-home/tomatoes>
- Gardening Australia Vegie Guide, tropical zone, monthly lists. Australian Broadcasting Corporation (Gardening Australia). <https://www.abc.net.au/gardening/tropical-months/10017962>
- Pick of the Crop: Grow What? Qld School Veggie Gardens, Tropical zone. Health and Wellbeing Queensland. <https://hw.qld.gov.au/wp-content/uploads/2026/07/HWQld_Pick_of_the_Crop_Factsheet-Qld-School-Veggie-Gardens-Oct-2023.pdf>
- Pick of the Crop: Grow What? Qld School Veggie Gardens, Subtropical zone. Health and Wellbeing Queensland. <https://hw.qld.gov.au/wp-content/uploads/2026/07/HWQld_Pick_of_the_Crop_Factsheet-Qld-School-Veggie-Gardens-Oct-2023.pdf>
- Gardening Australia Vegie Guide, subtropical zone, monthly lists. Australian Broadcasting Corporation (Gardening Australia). <https://www.abc.net.au/gardening/subtropical-months/10017988>
- Seasonal Planting Guide (Eastwood Seed Library). City of Ryde. <https://www.ryde.nsw.gov.au/files/assets/public/v/3/library/2024-01-seasonal-planting-guide.pdf>
- Gardening Australia Vegie Guide, temperate zone, monthly lists. Australian Broadcasting Corporation (Gardening Australia). <https://www.abc.net.au/gardening/temperate-months/10018002>
- Sow What When (Darebin, 2021). City of Darebin. <https://www.darebin.vic.gov.au/files/assets/public/v/1/waste-environment-and-climate/documents/sowwhatwhen2021webversion.pdf>
- Home Harvest (2015), Annual Planting Guide for Seedlings. Banyule, Nillumbik, Whittlesea and Manningham councils, text by Sustainable Gardening Australia. <https://nillumbik.vic.gov.au/files/assets/public/environment/activities-and-events/homeharvest-2015_webfile.pdf>
- When do I plant my vegetables?. Yarra Ranges Council with Knox City Council. <https://www.yarraranges.vic.gov.au/Our-services/Climate-and-environment/Sustainable-communities/Gardens-for-Harvest/When-do-I-plant-my-vegetables>
- SGA monthly 'in your patch' guides, Temperate section. Sustainable Gardening Australia. <https://www.sgaonline.org.au/october-in-your-patch/>
- Peter Cundall's year-round planting and sowing guide. ABC Hobart. <https://www.abc.net.au/hobart/peter-cundalls-year-round-planting-guide/10514064>
- Tomatoes and Show Day: fact or fiction. City of Hobart. <https://www.hobartcity.com.au/Council/News-and-publications/Hobart-News/Tomatoes-and-Show-Day-fact-or-fiction>
- Gardening Australia Vegie Guide, cool zone, monthly lists. Australian Broadcasting Corporation (Gardening Australia). <https://www.abc.net.au/gardening/cool-months/10018040>
- SGA monthly 'in your patch' guides, Cool to Cold section. Sustainable Gardening Australia. <https://www.sgaonline.org.au/october-in-your-patch/>
- Planting Matrix. Canberra Organic Growers Society (community group). <https://cogs.asn.au/organic-gardening/planting-matrix/>
- Food gardening: what to plant when. Green Adelaide (SA Department for Environment and Water). <https://www.greenadelaide.sa.gov.au/discover/food-gardening/food-gardening-what-to-plant-when>
- Edible school garden: planting and maintenance guide (p.11 table; pp.3-10 monthly herb lists). Government of Western Australia (Waste Authority). <https://www.wastesorted.wa.gov.au/assets/wss/resources/Toolkits%20and%20Factsheets/Edible_School_Garden_Guide.pdf>
- Gardening Australia Vegie Guide, arid zone, monthly lists. Australian Broadcasting Corporation (Gardening Australia). <https://www.abc.net.au/gardening/arid-zone-months/10017912>

Gardenate, Yates and The Seed Collection were not used. Several sources limit reuse to personal or non-commercial use or reserve all rights; we take only facts (months) from them, cited, and a person should confirm that this is acceptable before the table ships with the app (see `docs/DATA-GAPS.md`, "Reference calendar").

## How the engine compares

_Written by `npm run reference` on 2026-12-13 from `data/climate.json` (1995–2024, built 2026-12-13). Don't edit by hand._

A pair agrees when the engine suggests no start more than 2 weeks outside the sources' months, and misses no source month by more than 2 weeks. **21 of 162 pairs agree.** The others are `test.todo` in `src/domain/__tests__/reference-calendar.test.ts`; the engine has not been loosened to pass them (`docs/DATA-GAPS.md`, "Reference calendar").

| City | Agree |
|---|---|
| Darwin (0800) | 2 of 14 |
| Cairns (4870) | 2 of 14 |
| Brisbane (4000) | 2 of 14 |
| Lismore (2480) | 2 of 13 |
| Sydney (2000) | 2 of 16 |
| Canberra (2600) | 2 of 15 |
| Melbourne (3000) | 2 of 16 |
| Hobart (7000) | 2 of 15 |
| Adelaide (5000) | 3 of 16 |
| Perth (6000) | 2 of 16 |
| Alice Springs (0870) | 0 of 13 |

By plant, worst first. **Extra** weeks mean the plant's rules allow starts the sources don't (too loose: often `growMax` or `nightMax` too high for crops that bolt in heat). **Missing** weeks mean they forbid starts the sources give (too strict: often `sowMin` too high, `humidTender`, or a crop too long for the season). These are plant data to check against sources, not engine settings: engine-wide changes moved agreement by only 3 pairs (docs/DATA-GAPS.md).

| Plant | Agree | Weeks extra | Weeks missing | Worst city (weeks off) |
|---|---|---|---|---|
| Coriander | 0 of 11 | 109 | 83 | Alice Springs (35) |
| Capsicum | 0 of 11 | 60 | 118 | Alice Springs (52) |
| Tomato | 0 of 11 | 72 | 100 | Alice Springs (52) |
| Chives | 1 of 11 | 90 | 67 | Darwin (39) |
| Bush beans | 0 of 11 | 24 | 132 | Alice Springs (49) |
| Carrot | 0 of 11 | 81 | 70 | Sydney (25) |
| Parsley | 0 of 11 | 111 | 34 | Brisbane (31) |
| Zucchini | 0 of 11 | 51 | 93 | Alice Springs (35) |
| Basil | 1 of 11 | 73 | 71 | Alice Springs (25) |
| Cucumber | 0 of 11 | 45 | 92 | Alice Springs (35) |
| Mint | 1 of 6 | 129 | 0 | Perth (43) |
| Nasturtium | 0 of 6 | 77 | 29 | Perth (36) |
| Radish | 7 of 11 | 48 | 30 | Hobart (31) |
| Sunflower | 4 of 11 | 34 | 39 | Sydney (21) |
| Marigold | 0 of 6 | 19 | 43 | Sydney (26) |
| Lettuce | 7 of 11 | 0 | 48 | Alice Springs (27) |
| Lavender | 0 of 1 | 34 | 0 | Sydney (34) |

| City | Plant | Sources say | Engine says | Weeks extra | Weeks missing |
|---|---|---|---|---|---|
| Darwin | Tomato | Apr May Jun Jul | May | 0 | 14 |
| Darwin | Capsicum | Apr May Jun Jul | May | 0 | 12 |
| Darwin | Lettuce | Apr May Jun Jul | Jun | 0 | 13 |
| Darwin | Carrot | Apr May Jun | Not suited | 0 | 14 |
| Darwin | Cucumber | Apr May Jun Jul | May–Jun | 0 | 11 |
| Darwin | Bush beans | Apr May Jun | Jun | 0 | 8 |
| Darwin | Zucchini | Apr May Jun Jul | May–Jun | 0 | 11 |
| Darwin | Radish | Apr May Jun Jul | Jan–Feb and Jun–Jul | 5 | 8 |
| Darwin | Coriander | Apr May Jun | Not suited | 0 | 14 |
| Darwin | Mint | Apr May Jun | All year | 34 | 0 |
| Darwin | Parsley | Apr May Jun | Not suited | 0 | 14 |
| Darwin | Chives | Jan Feb Mar Apr Aug Sep Oct Nov Dec | Jan–Feb and Jun–Jul | 6 | 33 |
| Cairns | Tomato | Feb Mar Apr May Jun Jul Aug | Mar–Sep | 0 | 5 |
| Cairns | Capsicum | all year | Mar–Sep | 0 | 20 |
| Cairns | Lettuce | Feb Mar Apr May Jun Jul Aug Sep Oct Nov | Mar–Oct | 0 | 7 |
| Cairns | Carrot | Feb Mar Apr May Jun Jul Aug Sep Oct Nov | Mar–Sep | 0 | 12 |
| Cairns | Cucumber | Feb Mar Apr May Jun Jul Aug Sep | Mar–Oct | 0 | 5 |
| Cairns | Bush beans | all year | Mar–Oct | 0 | 18 |
| Cairns | Zucchini | Feb Mar Apr May Jun Jul Aug Sep | Mar–Oct | 0 | 5 |
| Cairns | Basil | Jan Jun Jul Aug Sep Oct Nov Dec | All year | 12 | 0 |
| Cairns | Coriander | Apr May Jun Jul Aug Sep | Mar–Aug | 0 | 2 |
| Cairns | Parsley | Apr May | Mar–Aug | 8 | 0 |
| Cairns | Chives | Jan Feb Mar Apr Aug Sep Oct Nov Dec | All year | 8 | 0 |
| Cairns | Nasturtium | Feb Mar Apr May Jun Jul Aug Sep | All year | 13 | 0 |
| Brisbane | Tomato | Jan Feb Mar Apr Aug Sep Oct Nov Dec | All year | 8 | 0 |
| Brisbane | Capsicum | Jan Feb Mar Aug Sep Oct Nov Dec | Aug–Jun | 9 | 0 |
| Brisbane | Carrot | Feb Mar Apr May Jun Jul Aug Sep Oct Nov | Most of the year | 4 | 0 |
| Brisbane | Cucumber | Jan Feb Mar Aug Sep Oct Nov Dec | Aug–Jun | 9 | 0 |
| Brisbane | Bush beans | Jan Feb Mar Apr Aug Sep Oct Nov Dec | Aug–Jun | 4 | 0 |
| Brisbane | Zucchini | Jan Feb Mar Aug Sep Oct Nov Dec | Aug–Jun | 9 | 0 |
| Brisbane | Basil | Jan Aug Sep Oct Nov Dec | Aug–Jun | 17 | 0 |
| Brisbane | Coriander | Sep Oct Nov Dec | Apr–Sep | 17 | 14 |
| Brisbane | Parsley | Mar Apr May | Most of the year | 31 | 0 |
| Brisbane | Chives | Jan Feb Mar Apr Aug Sep Oct Nov Dec | All year | 8 | 0 |
| Brisbane | Sunflower | Jan Feb Mar Apr Aug Sep Oct Nov Dec | Aug–Jun | 4 | 0 |
| Brisbane | Nasturtium | Feb Mar Apr May Jun Jul Aug Sep | Most of the year | 13 | 0 |
| Lismore | Tomato | Jan Feb Mar Apr Aug Sep Oct Nov Dec | All year | 8 | 0 |
| Lismore | Capsicum | Jan Feb Mar Aug Sep Oct Nov Dec | Aug–May | 7 | 2 |
| Lismore | Carrot | Feb Mar Apr May Jun Jul Aug Sep Oct Nov | All year | 4 | 0 |
| Lismore | Cucumber | Jan Feb Mar Aug Sep Oct Nov Dec | Aug–May | 7 | 2 |
| Lismore | Bush beans | Jan Feb Mar Apr Aug Sep Oct Nov Dec | Aug–May | 2 | 2 |
| Lismore | Zucchini | Jan Feb Mar Aug Sep Oct Nov Dec | Aug–May | 7 | 2 |
| Lismore | Basil | Jan Aug Sep Oct Nov Dec | Aug–May | 15 | 2 |
| Lismore | Coriander | Sep Oct Nov Dec | Apr–Sep | 19 | 14 |
| Lismore | Parsley | Feb Mar Apr May | All year | 30 | 0 |
| Lismore | Chives | Jan Feb Mar Apr Aug Sep Oct Nov Dec | All year | 8 | 0 |
| Lismore | Sunflower | Jan Feb Mar Apr Aug Sep Oct Nov Dec | Aug–May | 2 | 2 |
| Sydney | Tomato | Aug Sep Oct Nov Dec | Aug–Jun | 21 | 0 |
| Sydney | Capsicum | Aug Sep Oct Nov Dec | Sep–May | 17 | 4 |
| Sydney | Carrot | Jan Feb Mar Apr Dec | All year | 25 | 0 |
| Sydney | Cucumber | Jan Feb Sep Oct Nov Dec | Sep–May | 9 | 0 |
| Sydney | Bush beans | Jan Feb Sep Oct Nov Dec | Sep–May | 9 | 0 |
| Sydney | Zucchini | Jan Sep Oct Nov Dec | Sep–May | 13 | 0 |
| Sydney | Basil | Sep Oct Nov Dec | Sep–May | 17 | 0 |
| Sydney | Coriander | Mar Apr Aug Sep Oct Nov | All year | 16 | 0 |
| Sydney | Parsley | Jan Feb Mar Apr May Aug Sep Oct Nov Dec | All year | 4 | 0 |
| Sydney | Chives | Jan Feb Mar Sep Oct Nov Dec | All year | 17 | 0 |
| Sydney | Marigold | Jul Aug Sep Oct Nov Dec | Aug–May | 19 | 7 |
| Sydney | Sunflower | Aug Sep Oct Nov Dec | Sep–May | 17 | 4 |
| Sydney | Nasturtium | Jan Feb Aug Sep Oct Nov Dec | All year | 17 | 0 |
| Sydney | Lavender | Sep Oct Nov | All year | 34 | 0 |
| Canberra | Tomato | Jan Nov Dec | Nov–Dec | 0 | 6 |
| Canberra | Capsicum | Nov | Nov–Dec | 1 | 0 |
| Canberra | Lettuce | Jan Feb Mar Apr May Aug Sep Oct Nov Dec | Aug–Jun | 0 | 1 |
| Canberra | Carrot | Jan Feb Sep Oct Nov Dec | Sep–May | 9 | 0 |
| Canberra | Cucumber | Jan Sep Oct Nov Dec | Nov–Dec | 0 | 12 |
| Canberra | Bush beans | Oct Nov | Nov–Dec | 2 | 4 |
| Canberra | Zucchini | Sep Oct Nov | Nov–Dec | 2 | 9 |
| Canberra | Radish | Jan Feb Sep Oct Nov Dec | Aug–Jun | 12 | 0 |
| Canberra | Basil | Jan Sep Oct Nov Dec | Nov–Dec | 0 | 12 |
| Canberra | Coriander | Mar Apr May Jul Sep | Feb–Jun and Aug–Oct | 2 | 6 |
| Canberra | Mint | Jan Mar Apr Oct Nov Dec | Sep–May | 1 | 0 |
| Canberra | Parsley | Jan Feb Mar Sep Oct Nov Dec | Sep–May | 5 | 0 |
| Canberra | Marigold | Oct Nov Dec | Nov–Dec | 0 | 5 |
| Melbourne | Tomato | Sep Oct Nov Dec | Oct–Feb | 6 | 3 |
| Melbourne | Capsicum | Sep Oct Nov Dec | Oct–Feb | 5 | 7 |
| Melbourne | Carrot | Jan Feb Mar Apr Sep Oct Nov Dec | All year | 12 | 0 |
| Melbourne | Cucumber | Jan Sep Oct Nov Dec | Oct–Feb | 2 | 7 |
| Melbourne | Bush beans | Jan Feb Sep Oct Nov Dec | Oct–Mar | 0 | 7 |
| Melbourne | Zucchini | Sep Oct Nov Dec | Oct–Feb | 6 | 7 |
| Melbourne | Basil | Jan Sep Oct Nov Dec | Oct–Mar | 3 | 7 |
| Melbourne | Coriander | Mar Sep Oct Nov | Most of the year | 23 | 0 |
| Melbourne | Mint | Mar Sep | All year | 34 | 0 |
| Melbourne | Parsley | Jan Feb Mar Apr May Sep Oct Nov Dec | All year | 8 | 0 |
| Melbourne | Chives | Jan Feb Mar Apr May Sep Oct Nov Dec | All year | 8 | 0 |
| Melbourne | Marigold | Jan Feb Mar Apr May Jun Oct Nov Dec | Oct–Mar | 0 | 15 |
| Melbourne | Sunflower | Jan Aug Sep Oct Nov Dec | Oct–Feb | 1 | 11 |
| Melbourne | Nasturtium | Mar Apr May Sep Oct Nov | Aug–Mar | 8 | 10 |
| Hobart | Tomato | Jan Oct Nov Dec | Dec–Jan | 0 | 9 |
| Hobart | Capsicum | Jan Nov Dec | Jan | 0 | 9 |
| Hobart | Carrot | Jan Feb Mar Sep Oct Nov Dec | Sep–May | 5 | 2 |
| Hobart | Cucumber | Jan Nov Dec | Jan | 0 | 8 |
| Hobart | Bush beans | Oct Nov Dec | Jan | 1 | 12 |
| Hobart | Zucchini | Oct Nov Dec | Jan | 0 | 12 |
| Hobart | Radish | Nov Dec | Aug–Jun | 31 | 0 |
| Hobart | Basil | Jan Sep Oct Nov Dec | Jan | 0 | 17 |
| Hobart | Coriander | Mar Apr May Jul Sep | Aug–Jun | 17 | 3 |
| Hobart | Parsley | Jan Feb Mar Sep Oct Nov Dec | Sep–May | 5 | 2 |
| Hobart | Chives | Mar May Jun Aug Sep Oct | Sep–May | 12 | 10 |
| Hobart | Marigold | Oct Nov Dec | Dec–Jan | 0 | 10 |
| Hobart | Sunflower | Nov Dec | Jan | 0 | 8 |
| Adelaide | Tomato | Jan Jul Aug Sep Oct Nov Dec | Sep–May | 13 | 10 |
| Adelaide | Capsicum | Aug Sep Oct Nov Dec | Oct–Mar | 7 | 9 |
| Adelaide | Carrot | Jan Feb Mar Oct Nov Dec | All year | 22 | 0 |
| Adelaide | Cucumber | Jan Sep Oct Nov Dec | Oct–Mar | 4 | 5 |
| Adelaide | Bush beans | all year | Oct–Mar | 0 | 25 |
| Adelaide | Zucchini | Sep Oct Nov Dec | Oct–Mar | 8 | 5 |
| Adelaide | Basil | Jan Feb Sep Oct Nov Dec | Oct–Mar | 1 | 5 |
| Adelaide | Coriander | Mar Apr May Aug Sep Oct Nov | Mar–Oct | 4 | 3 |
| Adelaide | Mint | Jan Feb Mar Sep Oct Nov Dec | All year | 17 | 0 |
| Adelaide | Parsley | Jul Aug Sep Oct Nov Dec | All year | 20 | 0 |
| Adelaide | Chives | Jan Feb Mar Apr Sep Oct Nov Dec | All year | 12 | 0 |
| Adelaide | Marigold | Jan Feb Mar Apr May Jun Oct Nov Dec | Oct–May | 0 | 5 |
| Adelaide | Nasturtium | Jan Feb Mar Apr Oct Nov Dec | Aug–Jun | 9 | 0 |
| Perth | Tomato | Jan Feb Aug Sep Oct Nov Dec | Most of the year | 16 | 1 |
| Perth | Capsicum | Jan Sep Oct Nov Dec | Oct–May | 14 | 3 |
| Perth | Carrot | all year | Mar–Oct | 0 | 18 |
| Perth | Cucumber | Jan Aug Sep Oct Nov Dec | Oct–May | 14 | 7 |
| Perth | Bush beans | Jan Feb Mar Aug Sep Oct Nov Dec | Oct–May | 6 | 7 |
| Perth | Zucchini | Jan Feb Mar Aug Sep Oct Nov Dec | Oct–May | 6 | 7 |
| Perth | Basil | Feb Mar Apr May Sep Oct | Oct–May | 8 | 3 |
| Perth | Coriander | Apr May Jun Jul Aug Oct | Apr–Sep | 0 | 3 |
| Perth | Mint | Sep | All year | 43 | 0 |
| Perth | Parsley | Mar Apr May Jun Jul Aug Sep Oct | Mar–Aug | 0 | 9 |
| Perth | Chives | Feb Mar Apr May Jun Jul Aug Sep Oct | All year | 8 | 0 |
| Perth | Marigold | Jan Feb Mar Apr May Jun Oct Nov Dec | Sep–Jun | 0 | 1 |
| Perth | Sunflower | Jan Feb Oct Nov Dec | Oct–May | 10 | 0 |
| Perth | Nasturtium | Jan Feb Mar Apr Oct Nov Dec | Mar–Sep | 17 | 19 |
| Alice Springs | Tomato | all year | Not suited | 0 | 52 |
| Alice Springs | Capsicum | all year | Not suited | 0 | 52 |
| Alice Springs | Lettuce | all year | Apr–Aug | 0 | 27 |
| Alice Springs | Carrot | Feb Mar Apr May Jun Jul Aug Sep Oct | Apr–Jun | 0 | 24 |
| Alice Springs | Cucumber | Jan Feb Mar Aug Sep Oct Nov Dec | Not suited | 0 | 35 |
| Alice Springs | Bush beans | Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec | Not suited | 0 | 49 |
| Alice Springs | Zucchini | Jan Feb Mar Aug Sep Oct Nov Dec | Not suited | 0 | 35 |
| Alice Springs | Radish | all year | Mar–Sep | 0 | 22 |
| Alice Springs | Basil | Jan Mar Aug Sep Oct Nov Dec | Sep–Oct | 0 | 25 |
| Alice Springs | Coriander | Mar Sep Oct Nov Dec | Apr–Jul | 11 | 24 |
| Alice Springs | Parsley | Feb Mar Apr May | Apr–May | 0 | 9 |
| Alice Springs | Chives | Jan Feb Mar Apr Jul Aug Sep Oct Nov Dec | Mar–Sep | 3 | 24 |
| Alice Springs | Sunflower | Jan Feb Mar Apr Sep Oct Nov Dec | Sep–Jan | 0 | 14 |
