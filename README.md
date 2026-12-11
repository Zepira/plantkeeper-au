# PlantKeeper (Australia)

A garden planner for Australian postcodes, web first, built with Expo and React Native so the same screens can ship to iOS and Android later. Modelled on Anthropic's *Garden Planner* artifact, rebuilt (not copied) and tailored to Australia:

- **Postcode instead of ZIP**, and planting dates worked out from the postcode's climate (frost, heat, mean temperatures) rather than "weeks after the last frost". Most of Australia barely frosts.
- **Metric**: beds in metres on a 30 cm square grid, pots in cm.
- **South-side rule**: plants a metre or taller go along the south edge of the bed so they don't shade the rest.
- Australian plant names, pests and care notes.

## Run

```
npm install
npm run web          # dev server
npm test             # domain tests (vitest)
npm run typecheck
npm run build:web    # static site in dist/
```

## What's where

```
App.tsx                 state, saved to localStorage
src/domain/             pure TypeScript, no React Native
  types.ts              Plant, Climate, Cycle
  plants.ts             19 plants (draft, unverified)
  windows.ts            planting windows from climate + plant rules; jobs; zone label
  garden.ts             garden kinds, bed layout (treemap + companions + south band), "fill the bed"
src/data/climate.ts     postcode → climate (built data, or BOM capital-city stand-in)
src/ui/                 Setup, Picker, Year, Bed, Plan, map
scripts/build-climate.mjs   builds src/data/climate.json from SILO + ABS (run on your PC)
scripts/windows-report.ts   planting windows for the reference cities
docs/DATA-SOURCES.md    where every number comes from
docs/PLANT-DATA.md      how to add and verify plants
```

## Deploying

Firebase Hosting (free plan) via GitHub Actions: push to `main` to go live, and each pull request gets a preview link. One-off setup: `docs/DEPLOY.md`.

## Building the postcode climate data

See the header of `scripts/build-climate.mjs`. In short: unzip the ABS *Postal Areas 2021* shapefile into `scripts/abs/` (gitignored), then `npm run climate -- --email you@example.com`. It takes 20–40 minutes, caches every SILO answer, and can be re-run to resume.

## Accounts and data

Sign-in (Google or an emailed link) and saved plans use Firebase Auth and Firestore in `plantkeeper-67879`, shared with the 2024 PlantKeeper app but in separate collections (`plantCatalogue`, `users/{uid}/plans`). Signed out, the plan stays in the browser. Setup: `docs/DEPLOY.md`.

## Not in v1

"Ask Claude" features (how-to answers, Claude picking plants) need a server holding an API key; left out for now.
