# PlantKeeper (Australia)

A garden planner that teaches beginners to grow food in Australia, from their postcode, web first, built with Expo and React Native so the same screens can ship to iOS and Android later. Modelled on Anthropic's *Garden Planner* artifact, rebuilt (not copied) and tailored to Australia:

- **Postcode instead of ZIP**, and planting dates worked out from the postcode's climate (frost, heat, mean temperatures) rather than "weeks after the last frost". Most of Australia barely frosts.
- **Metric**: beds in metres on a 30 cm square grid, pots in cm.
- **South-side rule**: plants a metre or taller go along the south edge of the bed so they don't shade the rest.
- Australian plant names, pests and care notes.

## Run

```
npm install
npm run web            # dev server (real Firebase project)
npm run dev:emulator   # dev server on the Firebase emulators (port 8082): try sign-in and saving locally
npm test               # unit tests (vitest)
npm run typecheck
npm run lint           # ESLint with the studio's boundaries
npm run rules          # checks ESLint can't express
npm run test:rules     # Firestore rules on the emulator (needs Java)
npm run plants:check   # plant data checks (also in CI)
npm run plants:build   # data/plants -> src/data/catalogue.json (+ tips, learn)
npm run plants:report  # docs/DATA-COVERAGE.md
npm run reference      # engine vs published sowing months -> docs/REFERENCE-CALENDAR.md
npm run build:web      # static site in dist/
```

## What's where

```
App.tsx                     screens and state (welcome, Start here, settings, your plants, detail, setup, plan)
data/plants/<id>.json       the plant database: 101 draft records (56 food plants, 45 ornamentals), schema v3, one file each
data/sources.json           every source, its licence and how we may use it
data/consumption/           baselines, serves and preserve yields for "Your family's year" and Feed my family
data/tips/                  beginner tips with conditions
data/learn/                 the beginner course (course/) and job how-tos (how/), Markdown drafts
data/reference-calendar.json  published sowing months for 11 cities (tests)
data/climate.json           postcode climate (SILO + ABS), with chill hours
src/domain/                 pure TypeScript, tested: schema, windows, seasons, care, checks, recommend,
                            consumption, value, user plants, tips, garden map, plantings, checkPlan,
                            auto-arrange (property-tested with fast-check), next crop, today (jobs), journal, learn,
                            harvests (log, forecasts, calibration), family (need vs harvest by week)
src/data/                   the repository (Firestore adapter in firestore/, a fake for tests), catalogue,
                            climate loader, ALA name search
src/ui/                     screens (Today, Journal, Learn, GardenMap and AreaEditor: one hit-tested gesture each), tab bar
scripts/                    climate build (+ chill.mjs), plant tools, seed, rules checks, release gate
docs/                       PLAN, CONSUMPTION-MODEL, ADRs, PLANT-DATA (workflow), DATA-SOURCES, DATA-GAPS,
                            DATA-COVERAGE, DATA-WATCH, REFERENCE-CALENDAR, PERMACULTURE, STUDIO-LEARNINGS, CHANGELOG
```

Repo rules for people and Claude: `CLAUDE.md`. How the plant data works and how to verify it: `docs/PLANT-DATA.md`.

## Deploying

Firebase Hosting (free plan) via GitHub Actions: run the Deploy workflow (Actions → Deploy → Run workflow) to go live. Pushes and pull requests run CI only. One-off setup: `docs/DEPLOY.md`.

## Building the postcode climate data

See the header of `scripts/build-climate.mjs`. In short: unzip the ABS *Postal Areas 2021* shapefile into `scripts/abs/` (gitignored), then `npm run climate -- --email you@example.com`. It takes 20–40 minutes, caches every SILO answer, and can be re-run to resume.

## Accounts and data

Sign-in comes first (Google or an emailed link; ADR 0002). Saved plans (with welcome answers and prices), people's own plants and their gardens use Firebase Auth and Firestore in `plantkeeper-67879`, shared with the 2024 PlantKeeper app but in separate places (`plantCatalogue`, `users/{uid}/plans`, `users/{uid}/plants`, `users/{uid}/gardens` with `plantings` under each; ADRs 0003 and 0004). Signed out, the plan stays in the browser. Setup: `docs/DEPLOY.md`.

## Not in v1

"Ask Claude" features (how-to answers, Claude picking plants) need a server holding an API key; left out for now.
