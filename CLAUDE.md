# CLAUDE.md — PlantKeeper (Australia)

An app that teaches beginners to grow food in Australia and plans the year from their postcode's climate. Web first (Expo + React Native Web), iOS and Android later from the same code. The plan is `docs/PLAN.md`, with the screens and navigation in `docs/UX-PLAN.md`; the data model's decisions are in `docs/adr/`. Studio rules and how this repo follows them: `docs/STUDIO-LEARNINGS.md`.

## Read first, every session

1. This file, then `docs/PLAN.md` (§6a especially) and `docs/PLANT-DATA.md` before touching plant data.
2. `docs/STUDIO-LEARNINGS.md` before UI, build or Firebase work.
3. `docs/DATA-GAPS.md` to see what's known to be missing or doubtful.

## The plant database is the product

- **Every factual value has a source.** Nothing is copied from a source's wording, charts or tables: only facts, in our own words, cited in the record's `provenance` (`data/sources.json` holds the registry, with each source's licence and how we may use it).
- **Don't use** Practical Plants (non-commercial licence) or the PFAF database download (non-commercial unless licensed). **Cross-check only** (read to check a value, never as the source of one): PFAF web pages, FAO EcoCrop (until FAO grants commercial use), and the Gardenate, Yates and Seed Collection charts. **Starting points, cited, checked for Australia:** OpenFarm data (CC0; the service closed in April 2025) and USDA PLANTS (public domain). **ALA:** check the licence of each dataset (some are non-commercial). The full source table is `docs/research/planta-yield-nutrition.md` §4.
- **Southern hemisphere.** The sun is to the north and the seasons are reversed. Never copy northern-hemisphere months or "plant on the north side" advice. Timing fields never name months: months are worked out from the postcode's climate (`npm run plants:check` enforces it).
- **Australian names first** (capsicum, zucchini, silverbeet, rockmelon, spring onion), other names as aliases.
- **Claude drafts, a person verifies.** Unverified data is labelled in the app. A record is `verified` only when a person has checked it; Claude never sets `verified: true`. Confidence is set honestly: `low` when it's general knowledge or one source.
- **Keep an eye out.** Whenever you notice a gap, a doubtful value, a better source or a missing field, add one line to `docs/DATA-GAPS.md` (with the plant and field) before you finish the session, and mention it in your reply.

## Code rules

- **`src/domain` is pure TypeScript** (no React Native, Expo or Firebase), fully tested. ESLint enforces the boundary.
- **Only `src/data/firestore/` imports Firebase.** Screens use the `PlantKeeperRepository` from `src/data/backend.ts`; tests use `FakePlantKeeperRepository`.
- **Colours and type from `src/ui/theme.ts`**, never raw hex or `rgba(` in screens; no `fontWeight` with our custom fonts. `npm run rules` checks.
- **No Expo Router yet.** `AGENTS.md` (from the Expo template) says to use Expo Router with routes under `src`; this app is one `App.tsx` with a view switch until a milestone adopts the router (an ADR then). Follow this file where they disagree.
- **Dependencies:** Expo packages with `npx expo install` (`~` ranges); everything else pinned exactly (check that `npx expo install` didn't write `^`). Ask before adding any dependency.
- **Docs are code:** update the doc in the same commit as the behaviour. Every user-visible change goes in `docs/CHANGELOG.md`. A departure from `docs/PLAN.md` needs an ADR in `docs/adr/` in the same change.
- **Conventional commits** (`feat(data): …`, `fix(ui): …`, `docs: …`). Run `npm test`, `npm run typecheck`, `npm run lint` and `npm run rules` before each commit.
- **When something bites that isn't specific to PlantKeeper,** record it in `docs/STUDIO-LEARNINGS.md` under "PlantKeeper's own learnings", marked **→ studio**, and tell Alana so she can add it to the studio's LEARNINGS.

## Firebase (shared project: be careful)

- Project `plantkeeper-67879` is **shared with the 2024 PlantKeeper app.** Never read or write its `users` profile docs (`users/{uid}` itself), `userGardens`, `userPlants` or `plants`. This app uses only `plantCatalogue/{id}`, `users/{uid}/plans/{planId}`, `users/{uid}/plants/{id}`, `users/{uid}/gardens/{id}`, and `plantings`, `tasks`, `journal` and `harvests` under each garden.
- **Firestore rules: `firestore.rules` is the whole live file** (since 19 Dec 2026; the 2024 app's allow-all is gone, which Alana accepted: this app replaces it). Claude may publish it with `npm run rules:publish` (rules tests on the emulator first, then `firestore:rules` only, from `firebase/rules-publish.json`), once the change that needs it is merged, and says in the reply that rules went live. Before publishing, check the live rules still match `firestore.rules` apart from the change (someone may have edited them in the console); if they don't, stop and ask. **`storage.rules` still holds only our blocks:** never publish it; Alana merges it by hand. Keep `firestore` and `storage` out of the root `firebase.json` (a bare `firebase deploy` would publish them); the emulator uses `firebase/emulator.json`.
- **Cloud Storage:** only under `plantkeeper-au/users/{uid}/…` (plan images: ADR 0011). Never other paths in the bucket.
- **Esri (Find my plot, ADR 0012):** the free tier only, with pay-as-you-go off. Never store geocoder results (that's Esri's paid "stored" geocoding): the garden keeps the point the person taps. Never cache or save imagery tiles. Keep the "Powered by Esri" credit on the map.
- Rules tests (Firestore and Storage) run on the emulator (`demo-plantkeeper`, needs Java): `npm run test:rules`. Sign-in comes first (`docs/adr/0002-sign-in-first.md`); try it locally with `npm run dev:emulator` (sign in with an emailed link: the emulator records it, nothing is sent; read it from `http://127.0.0.1:9099/emulator/v1/projects/demo-plantkeeper/oobCodes`).
- **Deploying the web app is allowed** (hosting only: the Deploy workflow, or `npm run deploy`, from `main`). First check that any rules the change needs are live (publish Firestore rules first; Storage blocks Alana merges), and say in the reply what went live. **Don't run the Seed workflow** against the live project; say when it's ready and Alana runs it. The project is on the Blaze plan since 14 Dec 2026 (ADR 0011), with an A$5 budget alert; still no new paid services without an ADR and Alana's go-ahead.
- The Google Cloud project limit is reached: don't create another project.

## Commands

```
npm install
npm run web             # dev server (splits the climate files first)
npm run dev:emulator    # dev server on the Auth + Firestore emulators (demo-plantkeeper), port 8082
npm test                # unit tests (vitest)
npm run typecheck
npm run lint            # ESLint with the studio's boundaries
npm run rules           # checks ESLint can't express (scripts/rules.mjs)
npm run test:rules      # Firestore rules on the emulator
npm run rules:publish   # rules tests, then publish firestore.rules to the live project
npm run plants:build    # data/plants/*.json -> src/data/catalogue.json (+ tips, data/learn -> learn.json)
npm run plants:check    # schema, ids, sources, no month names, Learn how-tos cover every job (CI)
npm run plants:report   # docs/DATA-COVERAGE.md
npm run release:check   # fails while shipped data cites a source still waiting on permission (Deploy runs it)
npm run climate -- --email <your SILO email>   # rebuild postcode climate (in PowerShell quote the -- : '--')
npm run windows         # planting windows for the reference cities
```

## HQ

When a milestone step finishes, update HQ (project "PlantKeeper") through the HQ connector: complete finished tasks, add discovered ones (including the biggest data gaps), and end the reply with an **HQ updated** list. Never change HQ silently; if the connector is unreachable, say what you would have changed.

## Working with Alana

Designer and developer; has shipped Expo + Supabase apps. Explain native-module, build and store work in more detail than React work. Works on Windows for this repo. She reviews and verifies the plant data herself. Small, finished steps matter more than speed.
