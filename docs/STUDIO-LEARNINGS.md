# Studio learnings in PlantKeeper

PlantKeeper lives in its own repo (PLAN §9.4) but follows the Zepira Labs studio's LEARNINGS wherever they apply. This file goes through every entry in the studio's LEARNINGS (`zepira-apps/docs/LEARNINGS.md`) and Feed Shed's `apps/feedshed/docs/M0-FINDINGS.md` (read from `Zepira/zepira-apps` `main` on 12 Dec 2026) and says, for each, whether it **applies now** (and how this repo follows it), **applies at native** (M7, the iOS and Android builds), or **doesn't apply** (and why). The studio's ids are kept so the two stay traceable.

What's different here, in short: no `@zepira/*` packages (so no `<Screen>`, `AppShell`, presets or `useSkin()`); web first with React Native Web; Firebase JS SDK, not React Native Firebase; a Firebase project shared with the 2024 app; no Expo Router yet (one `App.tsx` with a view switch).

Checks: `npm run lint` (ESLint boundaries, `eslint.config.js`), `npm run rules` (`scripts/rules.mjs`), `npm test` (including `src/ui/__tests__/theme.test.ts`) and `npm run test:rules` (Firestore rules on the emulator).

## Layout, safe areas, status bar

| Id | Studio rule (short) | Here |
|---|---|---|
| L-L1 | Android is edge-to-edge; handle insets in JS | **Applies** (G6): `react-native-safe-area-context`; the web's insets are zero. |
| L-L2 | One `<Screen>` applies insets | **Applies** (G6): `src/ui/Frame.tsx` owns them, for every phone page and the tab bar. |
| L-L3 | Never `SafeAreaView` from `react-native` | **Applies:** `Frame` uses the one from `react-native-safe-area-context`. |
| L-L4 | No hardcoded tab-bar space | **At native.** No tab bar yet. |
| L-L5 | Test 3-button nav, a Samsung, small screens, 200% font | **Applies now (web part):** check new screens at 320 px wide and with browser text zoom. The device part is at native. |
| L-L6 | One header component | **Applies now** for the new D1 screens: one shared header in `src/ui`. |
| L-L7 | Android elevation sets z-order | **At native.** |
| L-L8 | Phone-only unless designed for iPad | Superseded by L-L11 in the studio. |
| L-L9 | iOS 26 navigation bar floats; let UIKit inset | **At native.** |
| L-L10 | A zero-length SVG arc with round caps draws a dot | **Applies now** to any ring or progress arc drawn with `react-native-svg` (none yet). |
| L-L11 | Design for tablets; turn iPad on only when ready | **Applies now:** the web build already runs at desktop widths, so layouts stay flexible (no fixed widths). `ios.supportsTablet` is `false` since G6, until the layouts are checked on an iPad. |
| L-L12 | Android keeps a dashed border until `borderStyle: 'solid'` | **At native.** |
| L-L13 | On a desktop window the tabs become a sidebar (`@zepira/ui`) | **Doesn't apply as written** (no shared UI). The idea applies: wide layouts from about 980 px, as `Setup` and `Plan` do. |

## Typography

| Id | Studio rule | Here |
|---|---|---|
| L-T1 | Custom fonts per weight; never `fontWeight` with them | **Applies now.** Inter and Newsreader are registered per weight (`F` in `src/ui/theme.ts`); `npm run rules` (`font-weight`) fails on `fontWeight` in screens. The SVG labels in `Bed.tsx` now use `SANS_SEMI` instead of `fontWeight="600"`. |
| L-T2 | Every type token has a `lineHeight` | **Applies now.** Every style in `text`, `goText` and `quietText` has one; `theme.test.ts` checks ≥ 1.15 × size. |
| L-T3 | Exactly-fitted text measured from font metrics | **Doesn't apply:** no exported images with fitted text. |

## Keyboard, modals, sheets

| Id | Studio rule | Here |
|---|---|---|
| L-K1 | `KeyboardAvoidingView` fails inside an Android `Modal` | **At native.** |
| L-K2 | Sheets pad `insets.bottom` | **At native.** |
| L-K3 | Android "modal" is a full-screen push | **At native** (and with a router). |
| L-K4 | Editor modals keep a draft and guard dismissal | **Applies now** to the "Your own plant" form (D1 step 11b): it keeps a draft and asks before throwing typing away. |
| L-K5 | Toasts above the keyboard; hardware Return submits twice | **At native.** |
| L-K6 | Android sheets: nested scrolling | **At native.** |
| L-K7 | Every password field has Show / Hide | **Doesn't apply:** sign-in is Google or an emailed link, no passwords. |

## Theme and colour

| Id | Studio rule | Here |
|---|---|---|
| L-TH1 | One token source; no raw hex in apps | **Applies now.** All colours in screens come from `T` in `src/ui/theme.ts`; `npm run rules` (`raw-colour`) fails on hex or `rgba(` in `App.tsx` and `src/ui` (theme excepted). Plant colours are data (`COLOUR` in `src/domain/plants.ts`, moving into the plant records). |
| L-TH2 | One styling system (StyleSheet + typed tokens) | **Applies now:** inline styles and `StyleSheet` with the tokens; no NativeWind or Tailwind. |
| L-TH3 | WCAG AA is tested | **Applies now:** `theme.test.ts` checks text pairs at 4.5:1 and chart and map marks at 3:1. |
| L-TH4 | Skin values come from the active preset | **Doesn't apply:** one theme, no presets. |
| L-TH5 | Exported images use a fixed palette | **Doesn't apply:** nothing is exported as an image yet. |
| L-TH6 | `theme.defaultMode` until the person picks | **Doesn't apply:** light only (`userInterfaceStyle: light`). Revisit if dark mode is added. |
| L-TH7 | Links look like links | **Applies now.** The "About SILO" link in `Setup` is now underlined with `accessibilityRole="link"`; new links in D1 follow suit. |

## Navigation and app shell

| Id | Studio rule | Here |
|---|---|---|
| L-N1 | Splash holds until fonts, theme and auth; hide once | **Applies now (web form):** `App.tsx` shows a spinner until fonts and auth are ready. The native splash is at native. |
| L-N2 | Back needs a fallback route | **At native / with a router.** No router yet; the view switch has no deep links. |
| L-N3 | First launch offline has no uid | **Doesn't apply:** no anonymous sign-in. Signed out, the plan lives in browser storage. |
| L-N4 | Create `users/{uid}` locally even if the read fails | **Doesn't apply, and must not:** `users/{uid}` profile docs belong to the 2024 app. We write only below `users/{uid}/plans` (and `users/{uid}/plants` from D1). |
| L-N5 | Background tasks registered in the entry file | **Applies since G6, nothing to register yet:** reminders have no buttons, so a tap only opens the app (ADR 0018). Add the task in `index.ts` if they ever get one. |
| L-N6 | Notification gotchas | **Applies (G6):** the Android channel `jobs` names no sound; `remindersFor()` plans at most 60, soonest first, and the app replaces them on every open (`src/ui/notify.native.ts`). |
| L-N7 | A page that keeps the tab bar is a stack in its tab | **When Expo Router comes in** (M1 or later). |

## Dev environment

| Id | Studio rule | Here |
|---|---|---|
| L-W1 | Short repo path with no spaces | **At native, and currently broken:** this clone is at `D:\Repos\Personal\Plantkeeper AU` (a space). Fine for the web; move it (for example `D:\pk`) before any local Android build. |
| L-W2 | `eas build --local` doesn't run on Windows | **At native.** |
| L-W3 | No Expo Go | **Applies (G6):** `expo-dev-client`; `npm run ios` / `npm run android` build the dev client. |
| L-W4 | Quote `--` in PowerShell through npm | **Applies now:** README commands that pass flags are written for both shells; scripts are plain Node (`scripts/rules.mjs`, `scripts/test-rules.mjs`), no shell syntax. |
| L-W5 | Dev build on an iPhone from Windows | **At native.** |
| L-W6 | Stale anonymous user replaced | **Doesn't apply:** no anonymous sign-in. |
| L-W7 | Offline testing over `adb reverse` | **At native.** |
| L-W8 | A demo Firebase config needs a well-formed API key | **At native.** The emulator tests use the `demo-plantkeeper` project id. |
| L-W9 | Local build on the real project | **At native.** |
| L-M1–M3 | macOS: iCloud, Xcode 27 simulator, AVD settings | **Doesn't apply now** (this repo is worked on Windows); L-M2 and L-M3 at native if built on the Mac. |

## Dependencies and build

| Id | Studio rule | Here |
|---|---|---|
| L-B1 | Expo packages `~` via `npx expo install`; everything else exact | **Applies now.** `npm run rules` (`pinned-deps`) fails on `^`. Note: `npx expo install` wrote `^` for `eslint` (not an Expo package); pinned by hand (P-7). One React version: single app, no `overrides` needed until a duplicate appears. |
| L-B2 | EAS channels; `fingerprint` runtime | **At native.** |
| L-B3 | CNG only; no `android/` or `ios/` committed | **Applies now:** both gitignored (`AGENTS.md` says the same). |
| L-B4 | Store credentials in EAS | **At native.** |
| L-B5 | `app.config.ts` can't import TS | **At native** (we use `app.json`). |
| L-B6 | Restart Metro after adding a workspace package | **Doesn't apply:** no workspaces. |
| L-B7 | Shared native modules pinned once | **Doesn't apply:** no shared packages. |
| L-B8 | `ITSAppUsesNonExemptEncryption: false` | **Applies (G6):** set in `app.json`. |
| L-B9 | `web.output` stays `'single'` | **Applies now:** set explicitly in `app.json`. |
| L-B10 | New routes fail typecheck until Metro runs | **With Expo Router.** |
| L-B11 | view-shot sizes differ per platform | **Doesn't apply.** |
| L-B12 | Wikimedia images need a User-Agent | **Applies later** (plant photos from Commons, if used). |
| L-B13 | Gallery saving permissions | **Doesn't apply.** |
| L-B14 | expo-image `blurRadius` | **Doesn't apply.** |
| L-B15 | Expo packages on the SDK's current patch | **Applies now:** run `npx expo install --check` before builds. |
| L-B16 | Crashlytics symbol upload hangs iOS Debug | **At native.** |
| L-B17 | vitest ≥ 5.1.0 in the monorepo | **Doesn't apply:** single package, vitest 2.1.8 installs cleanly. |
| L-B18 | No spaces in bundled asset names | **Applies now:** `npm run rules` (`asset-names`). |
| L-B19 | Shared RN Firebase / file-system code has `.web` stand-ins | **Doesn't apply now:** the Firebase JS SDK only. At native, decide JS SDK vs React Native Firebase behind the same repository. |
| L-B20 | Anchored regex in `no-restricted-imports` | **Applies now:** `eslint.config.js` uses `^(firebase\|@firebase\|firebase-admin)(/.*)?$`. |

## Secrets and security

| Id | Studio rule | Here |
|---|---|---|
| L-S1 | Gitignore secrets; gitleaks in CI | **Applies now:** `.gitignore` has the studio's patterns (service accounts, keystores, `.env*` except `.env.example`, Google config files); `npm run rules` (`gitignore`) checks them. The `FIREBASE_SERVICE_ACCOUNT` secret lives only in GitHub. Gitleaks in CI: not yet (a follow-up task in HQ). |
| L-S2 | No secrets in `EXPO_PUBLIC_*` | **Applies now:** `npm run rules` (`expo-public-secret`). The Firebase web config in `src/data/firestore/index.ts` is public by design. |
| L-S3 | Docs are code | **Applies now:** `npm run rules` (`doc-paths`) fails when `CLAUDE.md`, `README.md` or our own `docs/*.md` name a repo path that doesn't exist. Fixed three stale paths on the way in. |
| L-S4 | Rules use the shared `ownUserTree()` | **Applies now:** pasted unchanged into `firestore.rules` and used for `users/{uid}/plans`; `npm run rules` (`own-user-tree`) checks the copy. |

## Firebase and data

| Id | Studio rule | Here |
|---|---|---|
| L-F1 | One Firebase project per app (+ dev) | **Doesn't apply (decided):** `plantkeeper-67879` is shared with the 2024 app because the Google Cloud project quota is full (PLAN §9.5). Rules tests use `demo-plantkeeper`, so they run offline. |
| L-F2 | Maps keyed by id, not arrays | **Applies now** for new keys in the plan document (D1: foods, household, prices are maps keyed by id). `selected` stays a list for now (one writer, small). |
| L-F3 | Pure domain; only the Firestore folder imports Firebase; a Fake repository | **Applies now:** `PlantKeeperRepository` (`src/data/repository.ts`), the Firestore adapter in `src/data/firestore/`, `FakePlantKeeperRepository` with tests, and ESLint boundaries for `src/domain` and Firebase imports. |
| L-F4 | Read instants as number or Timestamp | **Applies when we read `updatedAt`** (not yet); convert in one pure function. |
| L-F5 | Enable APIs before creating Firestore | **Doesn't apply:** no new project. |
| L-F6 | Optional sign-in | **Departed from (ADR 0002):** sign-in comes first, at Alana's request, so every answer is on the account. The app still runs signed out only when Firebase isn't configured. Email-link limits matter more now (Feed Shed's finding below). |
| L-F7 | Shared top-level collections and id reuse | **Doesn't apply:** all user data is under `users/{uid}`. |
| L-F8 | Emulator tests wait with `waitForPendingWrites` | **Applies when the repository itself is tested on the emulator** (rules-only tests for now). |
| L-F9 | Compare server timestamps with `toMillis()` in rules | **Doesn't apply yet.** |
| L-F10–F12 | Supabase | **Doesn't apply.** |

## Store, review and monetisation

| Id | Studio rule | Here |
|---|---|---|
| L-ST1–ST2 | Trial disclosure; iOS trial product | **At native, if** the monetisation decision (PLAN §9.2) uses a trial. |
| L-ST3 | Flattened JPEG screenshots | **At native.** |
| L-ST4 | In-app account deletion plus a web page | **At launch** (web included, since accounts exist). |
| L-ST5 | Never use a competitor's name in store metadata | **Applies now** to anything public: Planta and the Garden Planner are named only in internal docs. |
| L-ST6–ST10 | Small Business Program, tester builds, shot build, free launch, no sign-in in screenshots | **At native / launch.** |

## Website

| Id | Studio rule | Here |
|---|---|---|
| L-WEB1 | Hidden on zepiralabs.com until submission | **At launch.** |
| L-WEB2 | Hosting's `**/.*` ignore drops `/.well-known` | **At native** (deep links). `firebase.json` has that ignore today. |
| L-WEB3 | Deep links need four matching pieces | **At native.** |
| L-WEB4 | Hosting site names are global | **Applies** when a custom site is added (`docs/DEPLOY.md`). |
| L-WEB5 | Decorative `<Svg>` spreads `SVG_HIDDEN` | **Applies to new screens (own form):** decorative SVGs get `aria-hidden` on the web; meaningful ones (the map) keep a label. The existing bed and year drawings carry information and keep theirs. |

Lenderoo follow-ups: **don't apply** (Lenderoo repo).

## Feed Shed M0 findings

| Finding | Here |
|---|---|
| Shared packages took a web app with options | **Doesn't apply** (no shared packages). |
| Firebase JS SDK under Metro needed nothing | **Applies:** same here. |
| Rules and repository tested together | **Applies:** rules tests now; add the repository on the emulator when it grows (L-F8). |
| `@zepira/core` wasn't web-safe | **Doesn't apply.** |
| Typed routes | **With Expo Router.** |
| ESLint pattern matched too much | **Applies:** anchored regex (L-B20). |
| Auth runs above the repository | **Applies loosely:** one module-level backend (`src/data/backend.ts`) for both. |
| Seeding a real project with no admin credentials | **Doesn't apply:** `scripts/seed-firestore.ts` uses `firebase-admin` with the service-account secret. |
| Leaflet assets / crowded labels | **Doesn't apply.** |
| One Firebase sign-in per browser | **Applies** when testing two accounts: two browsers, or `localhost` and `127.0.0.1`. |
| Creating Firebase projects (quota full) | **Applies:** the reason this app shares `plantkeeper-67879`. |
| `@zepira/ui` on the web: no readable width, screen-reader notes, opacity-only disabled state | **Applies as design advice:** cap reading width on wide screens; don't rely on opacity alone for disabled controls. |
| Email links: **5 a day on Spark** | **Applies now, and matters:** sign-in by emailed link will hit Spark's daily email limit with real users. Lean on Google sign-in or plan for Blaze (with the A$5 budget alert). |
| Hosting: Firebase Hosting on Spark | **Applies:** already chosen. |
| MapLibre for native maps | **Doesn't apply** (the garden map is drawn with SVG). |

## PlantKeeper's own learnings

Entries marked **→ studio** look generic; add them to the studio's LEARNINGS with `/learned` in the monorepo. Those with an id (17 Dec 2026, the studio's LEARNINGS in zepira-apps) are written down there, not yet enforced in shared code.

| Id | Learning | |
|---|---|---|
| P-1 | **react-native-web gives no `locationX` on press events.** Reading it gave `NaN`, which showed as "Invalid Date" in the year chart. Read `clientX` (web) or `pageX` and subtract the element's own page position, guarding against `NaN`. (`src/ui/Year.tsx`) | **→ studio: L-G7** |
| P-2 | **`tsc` can overflow the default Node stack** on this React Native type tree; the typecheck runs as `node --stack-size=4096 node_modules/typescript/bin/tsc --noEmit`. | **→ studio: L-B21** |
| P-3 | **`expo export` in CI needs `EXPO_OFFLINE=1`** or it stalls on the online version check (`.github/workflows/deploy.yml`). | **→ studio: L-B22** |
| P-4 | **In a Firebase project shared with another app, keep `firestore` out of the root `firebase.json`.** Otherwise a bare `firebase deploy` publishes your rules over the other app's. The emulator gets its own config (`firebase/emulator.json`). | **→ studio: L-F13** |
| P-5 | **`@firebase/rules-unit-testing` follows the `firebase` major:** 4.x for firebase 11, 5.x for 12, 6.x for 13. The newest won't install against an older SDK. | **→ studio: L-F14** |
| P-6 | **eslint-config-expo 58 turns on `react-hooks/set-state-in-effect`.** Synchronous `setState` in an effect fails lint; derive the value during render, or adjust state during render when a prop changes (`App.tsx` climate, `Setup.tsx` postcode). | **→ studio: L-B23** |
| P-7 | **`npx expo install` writes `^` ranges for packages it doesn't manage** (it did for `eslint`). Pin them by hand afterwards; `npm run rules` catches it. | **→ studio: L-B1** |
| P-8 | **This repo's path has a space** (`Plantkeeper AU`). Harmless for the web; move it before a local native build (L-W1). | PlantKeeper |
| P-9 | **`AGENTS.md` (from the Expo template) says to use Expo Router with routes in an `app` folder under `src`,** but the app is one `App.tsx` with a view switch. `CLAUDE.md` says which wins until the router arrives. | PlantKeeper |
| P-10 | **firebase-tools 15 warns that Java < 25 will be dropped in firebase-tools 16.** Java 21 works today; upgrade the JDK before bumping firebase-tools. | **→ studio: L-B26** |
| P-11 | **eslint-config-expo's `react/no-unescaped-entities` is an HTML rule.** In React Native `<Text>`, an apostrophe or quote renders as written; the rule only adds `&apos;` noise. Turned off in `eslint.config.js`. | **→ studio: L-B24** |
| P-12 | **Never import a helper from a `*.test.ts` file.** Vitest registers that file's tests again inside the importer. Shared test helpers go in a plain module (`src/domain/__tests__/climates.ts`). | **→ studio: L-B25** |
| P-13 | **ALA's species search (`bie-ws.ala.org.au/ws/search.json`) rejects `fq=kingdom:…`** and has no native-status field; filter `kingdom === 'Plantae'` in the client and link to the species page for native status. CORS is open, so the web app can call it directly. | PlantKeeper |
| P-14 | **Government and council sites often refuse automated reading** (403s, bot checks): NSW DPI, Agriculture Victoria, NT, WA DPIRD. Research agents must stop at a refusal rather than work around it, and say which pages a person should read. | **→ studio: L-R1** |
| P-15 | **Dates in scripts: use the local date, not `toISOString()`.** Australia is ahead of UTC, so a report run in the morning was stamped with yesterday's date. `new Date().toLocaleDateString('en-CA')` gives local YYYY-MM-DD. | **→ studio: L-B27** |
| P-16 | **Drag editors: one pan gesture on the canvas, hit-tested on press.** With react-native-gesture-handler 3, a pan per item and per handle competed with the canvas's own pan; the turn handle was cancelled at once and resize handles lagged as they moved under the finger. One canvas gesture that decides on press (handle, item or ground) has no conflicts (`src/ui/GardenMap.tsx`). | **→ studio: L-G1** |
| P-17 | **gesture-handler 3 with Reanimated installed: set `disableReanimated: true` for plain-JS callbacks.** Otherwise callbacks may be routed through worklets and `onUpdate` never reached React state on the web. | **→ studio: L-G2** |
| P-18 | **Synthetic drags in the browser pane need real pointer events with intermediate moves.** The pane's drag action sent none, so nothing moved; dispatching `pointerdown`, a dozen `pointermove`s and `pointerup` on the canvas did. Fake React input (setting `.value`) is unreliable; type with the real keyboard tools. | **→ studio: L-Q1** |
| P-19 | **`npm run dev:emulator` and `npm run test:rules` share the Firestore emulator port (8085).** Stop the dev emulator before running the rules tests. | PlantKeeper |
| P-20 | **Synthetic pointer events need the mouse's pointer id (1).** gesture-handler on the web calls `setPointerCapture`, which throws for a pointer id the browser doesn't know (7 failed; 1 worked). | **→ studio: L-Q1** |
| P-21 | **Drag out of a list item: put the GestureDetector on a plain View, not a Pressable.** gesture-handler on the web doesn't capture the pointer on `role="button"` elements, so a drag that leaves the button loses its moves (`src/ui/AreaEditor.tsx`, the tray). | **→ studio: L-G4** |
| P-23 | **react-native-web drops `accessibilityState={{ expanded }}`**: no `aria-expanded` reached the DOM, so tests and screen readers can't find expandable rows by it. Use `aria-expanded` directly on the web, or find rows by their text. | **→ studio: L-G8** |
| P-22 | **Property tests for layout code: check the generator produces real work.** fast-check passed 1000 gardens first time; a quick count (1808 of 2946 plants placed) confirmed the property wasn't passing on empty beds. | **→ studio: L-B28** |
| P-24 | **Firebase `deleteUser` needs a recent sign-in (about 5 minutes).** Check `currentUser.metadata.lastSignInTime` before deleting anything, and ask for a fresh sign-in first, so a refused login deletion doesn't leave a half-deleted account. Keep a pending flag so the person lands back on the delete screen. For Google Play's web deletion link, carry `?delete` through the email-link `continueUrl` and read it at module load, before the link handler tidies the address. | **→ studio: L-F15** |
| P-34 | **A local copy of a signed-in user's data must record whose it is.** Clearing it on sign-out isn't enough: a session can end without a sign-out (expired, signed out in another tab, an emulator reset), and the next account to sign in on that browser started from the last one's plan, then saved it into its own new account. Store the owner's uid beside the copy, and start from empty (before the load, so a failed load is covered too) when someone else signs in (`App.tsx`, `OWNER_KEY`). | **→ studio** |
| P-25 | **On Windows, never junction `node_modules` into a git worktree, or unlink the junction before `git worktree remove`.** `git worktree remove --force` followed the junction and deleted most of the main checkout's `node_modules` before failing with "Invalid argument". Remove the junction with `cmd /c rmdir <path>` (which leaves the target alone) first, or give the worktree its own `npm ci`. Recovery: `npm install` (a running emulator held `re2.node`, so `npm ci` failed with EPERM). | **→ studio: L-W10** |
| P-33 | **Parallel agents need their own scratch folders.** Two image agents working at once shared one scratchpad and the same helper script name (`dl.sh`); one overwrote the other's script mid-run, and a committed sticker (`chervil.webp`) ended up as a 0-byte file. Give each delegated agent its own subfolder and file names, and after they finish, check the tree for files they shouldn't have touched (`git status`, files under 2 KB) before committing. | **→ studio** |
| P-32 | **AI illustrations: generate raster on white, then cut them out yourself as stickers.** Recraft's vector SVGs ran 150–370 KB each (too big to bundle), and asking any image tool for a transparent background doesn't work. Turning white into transparency per pixel makes highlights inside the fruit see-through. Instead: mask what's darker than the paper, flood-fill from outside so holes count as inside, drop tiny islands, grow the mask with a blur-and-threshold for a round white border, cut outside. 512 px WebP comes out at 25–35 KB. Pillow alone does it (`scripts/sticker.py`). Built-in tool styles ignored the subject; the general model with the look written in the prompt worked. | **→ studio** |
| P-31 | **SVG art without a new dependency: `SvgXml` from react-native-svg.** Bundle the SVG text (a build script that cleans and checks each file into a JSON map) and draw it with `<SvgXml xml=… />`, which works on web, iOS and Android. No `react-native-svg-transformer` or `expo-image` needed. Strip scripts, event handlers, `foreignObject`, outside links and embedded pictures at build time (`src/domain/illustrations.ts`). | **→ studio: L-B29** |
| P-30 | **A text field inside a Pressable row: tapping the field fires the row.** On the web, a TextInput nested in a Pressable (a tickable list row) toggled the row when clicked. Put the field beside the Pressable in a plain row View instead (`src/ui/Shed.tsx`, item costs). | **→ studio: L-G6** |
| P-29 | **Aerial imagery you can trace: check the terms first.** Google's Map Tiles policy forbids tracing satellite imagery, and Mapbox allows it only for non-commercial use. Esri's World Imagery terms grant tracing to create vector data (free tier: 2 million tiles a month). Storing geocoder results is Esri's paid "stored" geocoding: store a point the person taps instead. Details in `docs/research/site-imagery.md` (ADR 0012). | **→ studio: L-R2** |
| P-28 | **Drawing with a pan gesture: use the pointer's position, not `translationX/Y`.** react-native-gesture-handler's translation is counted from when the pan was recognised, not from the press, so a box drawn from `onBegin`'s point plus the translation came out about half size. Convert the event's `x`/`y` to map coordinates on each update and at the end (`src/ui/GardenMap.tsx`, drawing). | **→ studio: L-G3** |
| P-27 | **Testing a file upload in the browser pane: replace `HTMLInputElement.prototype.click`.** The pane can't drive the native file chooser. Draw a test image on a canvas and wrap it in a `File`; for inputs of type file, set `files` with `Object.defineProperty` from a `DataTransfer`, then call `onchange`. This exercises the real shrink, upload and Storage emulator path. A Firebase Storage bucket now needs the Blaze plan, and the Storage emulator listens on 9199; `firebase/emulator.json` needs a `storage.rules` block. | **→ studio: L-Q2** |
| P-26 | **A drag out of a Pressable chip still fires its onPress on release** (react-native-gesture-handler pan inside a GestureDetector, on the web): the drop happened, then the tap "picked the chip up" again. Note the time the drag starts or ends and ignore taps within about 600 ms (`src/ui/GardenMap.tsx`, Plant your beds). | **→ studio: L-G5** |

- **P-32 → studio: profile before optimising pure planners.** PlantKeeper's Plan my year took 10 s; a CPU profile (`npx tsx --cpu-prof` on a script calling the pure function) showed 60% of it in a date-string parser and most of the rest in a per-week climate lookup, both called millions of times with the same few thousand inputs. Caching those two (a Map per direction for dates, a WeakMap per climate object for weeks) and the planting-life calculation took it to about 1.5 s, without touching the algorithm. Memoising React props (an inline `place={{…}}` object reran every useMemo keyed on it) mattered as much as the maths.

- **P-35 → studio: CocoaPods on Ruby 4 needs a UTF-8 locale.** `pod install` (and so `expo run:ios`) died with `Unicode Normalization not appropriate for ASCII-8BIT` when the shell had no `LANG`; the build then failed with "The sandbox is not in sync with the Podfile.lock". Run with `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` (or set them in the shell profile). Found on the first iOS dev build (G6, 19 Dec 2026).
- **P-36 → studio: the Firebase JS SDK on React Native.** `getReactNativePersistence` is only in the React Native build of Firebase's auth package, which Metro picks; tsc reads the web types, so its import needs a `@ts-expect-error` with the reason. `initializeAuth` throws if run twice (a development reload), so fall back to `getAuth`. Platform differences live in a `.native.ts` file beside the web one, which keeps the tests and typecheck on the web file (ADR 0018).
- **P-37 → studio: relative URLs have no site on the phone.** A web app that fetches its own static files by path (`/climate/…`) gets nothing on iOS or Android, and a quiet fallback can hide it (here every postcode used its state's capital). Give native an absolute base on the hosting domain, chosen by `Platform.OS`, and look for every `fetch('/…')` when a web app first runs native.
