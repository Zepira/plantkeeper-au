# PlantKeeper research: Planta, crop yield, and feeding a family

_Researched 12 Dec 2026 for the PlantKeeper replan (`plantkeeper/PLAN.md`, in this repo `docs/PLAN.md`). Prices are in the vendor's currency. Nothing here was installed or tested. Source of truth: the Zepira Labs Claude project._

## 1. Planta: what to take, what to change

**What it is.** Swedish indoor-plant care app (Planta AB), 7–10 million users, Apple Editor's Choice 2024. Free download, Premium subscription (US: about US$35–50/yr, US$9.99/month; lifetime US$99–199 offered in some regions).

| Planta feature | What it does | For PlantKeeper |
|---|---|---|
| **Smart care reminders** | Water, fertilise, mist, repot, clean, prune, overwinter. Schedule adapts using 30+ parameters plus local climate and weather; snoozing doesn't retrain it (a user complaint). | **Core.** Swap houseplant tasks for food-garden tasks: sow, pot on, harden off, plant out, water, feed, mulch, stake, thin, net, harvest, pull out, rotate. Drive from planting dates and the postcode's climate; weather later. |
| **Sites / rooms** | Plants organised by room, with light level and distance from window asked at setup. | **Core → Gardens and areas.** Beds, plots, pots and window boxes, each with exact size, sun hours and position on a map of the garden. |
| **Plant identification** (photo) | AI scan → care plan. | Later. Food gardeners mostly know what they planted; ID matters for weeds and pests more. |
| **Dr. Planta** | Diagnosis of yellow leaves, spots etc., plus expert team. | Later, with Claude: "what's wrong with my zucchini?" from a photo. Needs a server (Blaze) and API costs. |
| **Light meter** | Phone camera estimates light per spot. | Useful outdoors too (sun vs part-shade beds). Low priority; ask "hours of direct sun" first. |
| **Care Share** | Share the schedule with family or a plant-sitter, live task completion. | **Core.** Households garden together; also maps to "feed the family". |
| **Journal** | Log care, photos, notes, growth over time. | **Core**, plus a **harvest log with weights**, which also calibrates yield estimates (§2). |
| **Guides, recommendations, community** | Step-by-step guides, plant suggestions, discussion groups. | **Core: Learn.** Beginner course and how-to cards for each task. Community later. |

**The gap Planta leaves:** it doesn't do layout, seasons, succession, yield or quantities. Those are what food growers need, and what the drag-and-drop planners (GrowVeg, Planter, Seedtime, VegPlotter) do. None of those combine beginner teaching, care reminders and "how much should I grow for my family" in one Australian app.

## 2. Crop yield: how to get realistic numbers

### What the evidence says about home-garden yields

| Source | Where | Result | Licence / use |
|---|---|---|---|
| Csortan et al. 2020, 34 South Australian home gardens | Adelaide | Median 0.21 kg/m² per 30 days (about 2.5 kg/m²/yr); range 0.02–1.42 per 30 days. Smaller, more intensive gardens, more time and more water → higher yields; raised mixed beds highest. Per-crop harvest weights in Supplementary Table S4. | Open-access paper (PMC); cite, extract facts |
| Same Adelaide research (The Conversation) | Adelaide | Per-garden yields ranged **0.24–16.07 kg/m²/yr** | — |
| McDougall et al. 2019, 13 urban gardeners | Sydney | Average nearly 6 kg/m²/yr (range 2–15.5) | Paper; facts |
| University of Canberra CBRLocalFood, 2024 | Canberra | 2.3–5.7 kg/m²/yr from citizen-measured annual data | Stakeholder report; facts |
| MYHarvest (Univ. of Sheffield) citizen science, 39 crops | UK | Average 1.93 kg/m²/yr; household median 1.4 kg/m²/yr | Papers CC BY 4.0 (e.g. Edmondson 2020); per-crop tables in supplements |
| Edmondson et al. 2020, Leicester allotments | UK | Average 2.3 ± 0.2 kg/m²; own-grown yields similar to commercial, higher for beans, leeks and raspberries, lower for tomatoes, carrots and cabbages | CC BY 4.0 |
| US extension planning tables (Michigan State, LSU, Mississippi State, NC State CEFS, Minnesota) | US | Per-crop yield per 100 ft row or 100 sq ft, plus "amount needed per adult / family of four". MSU: tomatoes 55 lb/100 sq ft (≈2.7 kg/m²), Swiss chard 49 (≈2.4), pumpkins 60 (≈2.9), radish 11 (≈0.5) | Tables are copyrighted; the numbers are facts. Compile our own table and cite. |
| ABS 1992 household survey | Australia | Average backyard grew about 70 kg of vegetables a year | Historical context only |

**Takeaways**
- A realistic all-crop average for Australian home gardens is **about 2–6 kg/m²/yr**, with a 60× spread between gardeners. Skill, time and water matter more than climate.
- Per-crop figures exist (US extension tables for most crops; UK and SA supplementary tables for fewer crops), but none is Australian and complete. **We have to compile our own table.**

### Recommended approach (layered)

1. **Per-crop base table** (our own, in `plants.ts` or `plantCatalogue`): `yield: { perPlantKg?: [low, typical, high], perM2Kg?: [low, typical, high], basis: 'per plant' | 'per m2 per crop', sources: [...] }`.
   - Fruiting crops (tomato, zucchini, capsicum, cucumber, beans): **per plant per week of picking**, so yield follows the season the climate engine already computes. Short seasons give less.
   - One-shot crops (carrot, beetroot, lettuce heads, potatoes, onions): **per m² per crop**.
   - Cut-and-come-again (silverbeet, kale, herbs): per plant per week.
   - Fill each value from at least two sources: a US extension table (converted: 1 lb per 100 sq ft = 0.049 kg/m²) and the UK or SA citizen-science figures. Where they disagree, take the lower as "typical" for beginners.
2. **Skill and care multiplier.** Beginners start on "low", moving to "typical" after a season of logged harvests. Be honest in the UI: "a beginner usually gets 1–2 kg from this bed; experienced growers 4+".
3. **Season fit.** Scale by the share of the ideal picking window the postcode allows (`cycleOf` already gives this), and use zero where the plant isn't suited.
4. **Harvest log calibrates it.** Users weigh as they pick, as MYHarvest participants do. Use that to adjust the user's own multiplier (per crop, then overall). Later, with consent, anonymised aggregates by zone become the first open Australian home-garden yield dataset. That's a real advantage over competitors, and potentially a research partnership (Univ. of Canberra, Adelaide groups).

## 3. Feeding a family: what to measure

**Use serves of vegetables and fruit, not calories, as the main goal.**
- The 2013 Australian Dietary Guidelines set daily serves by age and sex. For example, vegetables: 2.5 serves (2–3 yrs), 4.5 (4–8), 5 (9–11), 5–5.5 (12–18), 6 for men 19–50, 5 for women. Fruit: 1, 1.5, then 2 from 9 years. A serve is 75 g of vegetables or 150 g of fruit.
- **The guidelines are being revised.** Draft for consultation Dec 2026; final 2027, with more emphasis on plant foods. Keep the serves table as data that can be swapped.
- **Calories are a secondary view.** Vegetables provide few calories. A backyard won't feed a family's energy needs except through potatoes, sweet potato, pumpkin, corn and dried beans. Show "% of your vegetables" as the headline and "kJ from the garden" as a detail.
- Energy needs: NHMRC Nutrient Reference Values, Estimated Energy Requirements by age, sex and activity (tables in the NRV summary). Energy and nutrients per food: **Australian Food Composition Database (FSANZ)**, Release 3, 1,588 foods. **Licence check needed:** the data-user licence says CC BY-SA 3.0 AU (share-alike), while the About document and data.gov.au list CC BY. Confirm with FSANZ before shipping; share-alike may oblige us to publish derived nutrition data under the same licence.

**Sense check (example family of 2 adults, children 6 and 10):**
Vegetables ≈ 6 + 5 + 4.5 + 5 = 20.5 serves/day × 75 g ≈ **1.5 kg/day ≈ 560 kg/yr**. At 2.5 kg/m²/yr (Adelaide median) that's about **220 m²**; at 6 kg/m² (Sydney average) about **95 m²**. A 1.2 × 2.4 m bed (2.9 m²) gives roughly **7–17 kg/yr, about 1–3%**. **The app must set honest expectations and celebrate partial goals** ("this bed covers your salad greens from May to October"), not promise self-sufficiency.

## 4. Plant data sources we can use (checked 12 Dec 2026)

**Rule:** facts in our own words, cited; nothing copied wholesale; check each source's licence before bulk use. Commercial use matters because PlantKeeper will be sold.

| Source | What it gives | Licence / status | How we use it |
|---|---|---|---|
| **Atlas of Living Australia** (ALA) and the APNI/APC name indexes behind it | Accepted names, synonyms, native status and where species occur; good for bush food and natives | Mostly CC BY, but **per dataset** (some CC BY-NC) | Name lookup and native status for user-added and catalogue plants; check the licence on each dataset used |
| **OpenFarm** (dump on GitHub) | Crowd-written growing basics (spacing, sun, sowing) for common crops | Data CC0 (public domain); service closed April 2025; US-centric, uneven quality | Starting point for drafts; every value re-checked for Australia |
| **USDA PLANTS** | Traits for many species: growth habit, height, pH, drought and shade tolerance, root depth | US government, public domain | Trait defaults for user plants and gap filling (US conditions; flag) |
| **Wikidata / Wikimedia Commons** | Names in many languages, taxon ids, photos | Wikidata CC0; photos per image licence (often CC BY-SA) | Name matching; photos only with per-image attribution |
| **FAO EcoCrop** (CSV copy in the OpenCLIM GitHub repo) | Temperature, rainfall, pH and season-length limits for about 2,500 crops | FAO material is usually CC BY-NC-SA unless FAO grants commercial use | Cross-check only; request commercial use from FAO before importing |
| **Food Plants International** (Bruce French, Tasmania) | 33,000+ edible species incl. Australian natives, plain-English, referenced | Free resource, licence not stated | Ask for permission; a strong partner for bush food and rare edibles |
| **State agriculture departments** (NSW DPI Primefacts, Agriculture Victoria, QLD, WA DPIRD) | Australian growing guides: climate, sowing, spacing, pests | Varies by state; check each copyright page (some states are CC BY 4.0) | Main source for Australian facts, cited |
| **PFAF** | Uses, hardiness, cultivation for 8,000 plants | Website text CC BY 4.0; database download non-commercial | Cross-check only, unless PFAF licenses it |
| Practical Plants | Polycultures, guilds | Non-commercial | Don't use |
| Perenual and similar plant APIs | Houseplant-leaning care data | Paid, terms restrict caching | Not needed now |

**For user-added plants:** start from a catalogue plant ("a variety of tomato"), or search a name (ALA for Australian names and native status, GBIF/Wikidata for others). The app pre-fills traits from category defaults and USDA PLANTS where it can, clearly marked "your data" or "estimated", and the user fills what they know.

**Consumption data:** ABS *Apparent Consumption of Selected Foodstuffs* (CC BY 4.0, grams per person per day by food; 2024–25 latest) and Hort Innovation's *Horticulture Statistics Handbook* (per capita supply by commodity; copyright, so ask before using a table). See `plantkeeper/CONSUMPTION-MODEL.md` (in this repo `docs/CONSUMPTION-MODEL.md`).

## Sources
- Planta: App Store listings (US, IE, DK) and getplanta.com.
- Garden planners: Planter, Seedtime, GrowVeg comparisons (2026 roundups).
- Csortan et al. 2020 (PMC7156066); The Conversation, "Fennel looking a bit feeble?"; University of Canberra CBRLocalFood stakeholder report (Oct 2024); Cameron Leckie summary of McDougall 2019.
- Edmondson et al. 2020, *Feeding a city* (CC BY 4.0); Gulyas et al. 2024, *Plants, People, Planet*; MYHarvest guidelines.
- Michigan State University vegetable production chart (Table 4); LSU AgCenter expected yields; Mississippi State planting guide; NC State CEFS planting guide; University of Minnesota planning tables.
- ABS, NHMRC 2013 Australian Dietary Guidelines serves table; NHMRC Dietary Guidelines review pages (Dec 2026); Eat for Health, dietary energy (NRV).
- FSANZ, Australian Food Composition Database Release 3, data user licence and data.gov.au listing.
