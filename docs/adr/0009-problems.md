# ADR 0009: A sourced problems group (pests, diseases and disorders)

- **Status:** accepted, 13 Dec 2026
- **Follows:** ADR 0001 (the plant data model), ADR 0008 (schema v3). **Fulfils:** `docs/PLAN.md` §7, crop guides list "problems".

## Context

M4's crop guides show `beginner.mistakes` (what people do wrong), but not what goes wrong with the plant: the pests, diseases and disorders a beginner meets in Australia (fruit fly, cabbage white caterpillars, powdery mildew, blossom end rot). PLAN §7 asked for them, and DATA-GAPS logged the missing field.

## Decision

- A new optional group, **`problems`**: up to 8 entries, most common first, each with `name`, `kind` (pest, disease or disorder), `signs` (what you see), `fix` (what to do now, gentlest step first, before any spray) and optional `prevent`.
- It's tracked in `GROUPS` like `look`: when a record has problems, `plants:check` wants a source and a confidence for the group, and scans it for month names and northern orientation. It isn't in `REQUIRED_GROUPS`, so records without it still pass.
- No schema version bump: the field is optional and v2 and v3 records both accept it. People's own plants (v2, `users/{uid}/plants`) don't get it, so the Firestore rules don't change.
- No product or chemical brand names; name the method (pick off, net, hose off, an organic soap spray) and leave product choice to the label.
- The plant page shows a "Pests and problems" card with the unverified-data label.

## Consequences

- Data for 56 food plants is drafted from cited sources (Australian first), `verified: false`, confidence set honestly.
- Later: link problems to Today (a "check for fruit fly" job already exists as a care rule) and to Learn how-tos.
