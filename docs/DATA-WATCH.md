# Data watch

Things to re-check on a schedule, because they change outside our control. Review monthly with `docs/DATA-COVERAGE.md` and `docs/DATA-GAPS.md` (HQ task "Review PlantKeeper data quality").

| What | Why it matters | When | Where it's used |
|---|---|---|---|
| **Australian Dietary Guidelines** (NHMRC) | Revised guidelines: consultation closes 18 Feb 2027, final version due in 2027. Serves by age may change. | When the final guidelines are published, then yearly | `data/consumption/serves.json` |
| **FSANZ food composition licence** | The licence pages disagree (CC BY vs CC BY-SA); share-alike would change what we can publish. | Before any nutrition or kJ feature; HQ task to ask FSANZ | Preserve conversions (AUSNUT edible portions); later nutrition |
| **Hort Innovation permission** | Its terms forbid reproduction, automated extraction and AI use without written consent; ~30 baseline splits rest on its Handbook. | Until answered; before any release | `data/consumption/baselines.json` |
| **ABS Apparent Consumption** | New release each year (2024–25 released Oct 2026). | Each release (about October) | `data/consumption/baselines.json` |
| **SILO normals period** | Normals are 1995–2024; roll forward and rebuild yearly. Chill hours come from the same data. | Each January: `npm run climate -- --email …` | `data/climate.json` |
| **Source licences and pages** | Several sources reserve rights or allow only non-commercial use; pages move (WA DPIRD's old pages are gone). Re-check `licenceChecked` dates and dead links. | Every 6 months, and before launch | `data/sources.json` |
| **State department pages** | Many refused automated reading during drafting; when read by a person, confidence can go up. | As records are verified | `data/plants/` |
| **Reference calendar** | Engine vs published sowing months; re-run after changing climate rules or climate data. | After any climate-rule change: `npm run reference` | `docs/REFERENCE-CALENDAR.md` |
| **Plants marked "wrong for me"** | Once people can say a date or a pick was wrong for them, the most-flagged plants are the first to review. | Monthly, once the feedback exists (M3+) | `data/plants/` |
| **Spark plan limits** | Email-link sign-in is limited on Spark (about 5 emails a day, per Feed Shed's findings), and sign-in is now required (ADR 0002). | Before inviting real users | Sign-in |
