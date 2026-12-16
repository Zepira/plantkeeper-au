# Deploying the web app

Firebase Hosting, on the project's Blaze plan since 14 Dec 2026 (ADR 0011: Cloud Storage for plan images needs it). The app is still a static site with no server. GitHub Actions builds and deploys it.

## One-off setup (about 10 minutes)

1. **Firebase project:** the existing `plantkeeper-67879` (set in `.firebaserc`, `.github/workflows/deploy.yml` and `src/data/firestore/index.ts`). Blaze plan, with a budget alert (Google Cloud console → Billing → Budgets & alerts: A$5 a month, alerts at 50%, 90% and 100%).
2. **Turn on Hosting.** In the project: Build → Hosting → Get started. You can skip the CLI steps it shows.
3. **Make a deploy key.** Project settings → Service accounts → Generate new private key. A JSON file downloads. It is a secret: don't commit it or paste it into chat.
4. **Give it to GitHub.** github.com/Zepira/plantkeeper-au → Settings → Secrets and variables → Actions → New repository secret. Name: `FIREBASE_SERVICE_ACCOUNT`; value: the whole contents of the JSON file. Then delete the downloaded file.
5. **Deploy.** Actions → Deploy → Run workflow (on `main`). Pushing to `main` doesn't deploy: do the sign-in and rules steps below first. The site goes live at `https://plantkeeper-67879.web.app` (and `.firebaseapp.com`). For a nicer address, add a custom domain or a second site (Hosting → Add another site) and set `site` in `firebase.json`.

Deploying is manual (12 Dec 2026): run the Deploy workflow when you want the live site updated. Pull requests and pushes run CI only.

**Account deletion link** for the App Store and Google Play listings: `https://plantkeeper-67879.web.app/?delete` (or your custom domain with `?delete`). It opens Delete my account after sign-in (ADR 0007).

The workflow first runs `npm run release:check` (ADR 0006), which fails while shipped data cites a source marked `needsPermission` in `data/sources.json` without a recorded `permission`. Today that's Hort Innovation's Handbook (the per-food consumption figures). When written consent arrives, add `"permission": { "grantedOn": "YYYY-MM-DD", "by": "<who agreed>" }` to that source.

## Sign-in and database (one-off)

The app uses Firebase Authentication and the project's existing Firestore database, which it shares with the 2024 PlantKeeper app. The new app only touches its own places: `plantCatalogue/{id}`, `users/{uid}/plans/{planId}`, `users/{uid}/plants/{id}`, `users/{uid}/gardens/{id}`, and `plantings`, `tasks`, `journal` and `harvests` under each garden; in Cloud Storage, only files under `plantkeeper-au/`. It never reads or writes the old `users` profile docs, `userGardens`, `userPlants` or `plants`.

1. **Sign-in methods.** Authentication → Sign-in method: enable **Google**, and **Email/Password** with **Email link (passwordless sign-in)** switched on. `plantkeeper-67879.web.app` and `.firebaseapp.com` are authorised domains by default. Add any custom domain under Authentication → Settings → Authorised domains.
2. **Security rules. Merge, don't replace.** Firestore → Rules: copy the `ownUserTree` function and the blocks marked NEW from `firestore.rules` into the rules already there, next to the existing `match` blocks, then Publish. Publishing the file as it is would replace the old app's rules.
3. **Storage for plan images (ADR 0011).** Storage → Get started, if the project has no bucket yet: keep the default bucket name (`plantkeeper-67879.firebasestorage.app`, as in the app's config) and pick location `australia-southeast1` (Sydney). Then Storage → Rules: if they're still the default `allow read, write: if false`, replace them with `storage.rules`. If the 2024 app has rules there, merge the `ownUserTree` function and the block marked NEW into them instead. Do this **before** deploying a version with plan images: without a bucket, deleting a garden fails.
4. **Find my plot (ADR 0012).**
   - **Account:** create a free ArcGIS Location Platform account at location.arcgis.com and leave pay-as-you-go off.
   - **Key:** under Developer credentials → API key, make a key with the **Basemaps** and **Geocoding** privileges. Under Referrers, add `https://plantkeeper-67879.web.app`, `https://plantkeeper-67879.firebaseapp.com`, your custom domain, and `http://localhost:8082` for local testing.
   - **GitHub:** add the key as the repository secret `ARCGIS_KEY` (Settings → Secrets and variables → Actions).
   - **Rules:** merge the updated gardens block from `firestore.rules`, which now allows `site`.
   - **Local testing:** put the key in `.env.local` (see `.env.example`).
5. **The Shed (U4) and costs (U7).** Merge the updated plans block from `firestore.rules` (it now allows `shed`, the ticked shopping-list items, and `costs`, what was spent) **before** deploying a version with the Shed. Without it, saving the plan fails once someone ticks an item.
6. **Plant table.** Actions → Seed plants → Run workflow. It builds the catalogue from `data/plants/` and writes it to `plantCatalogue` (100 draft records). Run it again whenever `data/plants/` changes. Until then the app uses the copy bundled in the code.

Climate data is not in Firestore: `npm run build:web` splits `data/climate.json` into small files under `/climate/` that Hosting serves (no database reads, no cost).

## Deploying by hand instead

```
npm run build:web
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

## Custom domain (later)

Hosting → Add custom domain, e.g. `plantkeeper.zepiralabs.com`; add the DNS records it shows at your DNS host.
