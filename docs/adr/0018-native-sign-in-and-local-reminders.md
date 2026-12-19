# ADR 0018: The phone app: native Google sign-in on the JS SDK, and local job reminders

- **Status:** accepted, 19 Dec 2026 (Alana's answers for G6). Built in G6 (`docs/GARDEN-CARE-PLAN.md`).
- **Departs from:** `docs/PLAN.md` M3, "push notifications on native": reminders are local notifications, not server push. **Follows:** ADR 0002 (sign-in first), ADR 0017 (care for the garden you have), studio LEARNINGS L-W3, L-N5, L-N6, L-B8, L-L11.

## Context

The app has run only on the web. G6 makes it a phone app (Expo dev build), so the care jobs from G5 can remind people. Three things the web version did can't work as they are on a phone:

- **Sign-in** is a Google popup and an emailed link that comes back to the website. Neither exists in a native app, and sign-in comes first (ADR 0002).
- **Staying signed in:** the Firebase JS SDK keeps its session in browser storage, which the phone doesn't have.
- **Reminders:** a web page can't remind anyone.

The studio's apps use React Native Firebase (the native SDKs) with native Google and Apple sign-in. PlantKeeper uses the Firebase JS SDK on the web, behind `src/data/firestore/`.

## Decision

- **One Firebase SDK: the JS SDK, on the phone too.** Only sign-in differs by platform: `src/data/firestore/platform.ts` (web) and `platform.native.ts` (iOS and Android, picked by Metro). On the phone:
  - Google sign-in is native (`@react-native-google-signin/google-signin`); its ID token signs in to Firebase with `signInWithCredential`.
  - The session is kept with `getReactNativePersistence(AsyncStorage)` (`@react-native-async-storage/async-storage`).
  - Signing out also signs out of Google, so the next person can pick another account.
- **Email links on the phone wait** for app links on the hosting domain (a later step). Until then the phone offers them only on the emulator, where the link comes back through the app's `plantkeeper://` scheme. `emailLinkOffered` hides the email form otherwise.
- **The app id is `com.zepiralabs.plantkeeper`** on both stores, like the studio's apps. An iOS and an Android app with that id are registered in the shared Firebase project (`plantkeeper-67879`): the iOS one made Google's iOS OAuth client. The client ids are in `platform.native.ts`; they aren't secrets.
- **Reminders are local notifications** (`expo-notifications`): the phone schedules them from its own job list, with no server and no cost.
  - `remindersFor()` in `src/domain/reminders.ts` (pure, tested) makes one reminder per day with jobs, at the hour chosen. It goes soonest first, at most 60 (iOS keeps 64), and only as far as the job list reaches (four weeks).
  - `src/ui/notify.native.ts` replaces every scheduled one whenever the jobs or the settings change, and when the app comes back to the front.
  - A tap opens Home. There are no buttons, so there is no background task (L-N5).
  - The Android channel names no sound (L-N6). The settings live on the phone (AsyncStorage) and are off until the person turns them on in Settings, which asks for permission then.
- **Dev builds, no Expo Go** (L-W3): `expo-dev-client`. It needs **Xcode 27.1 or later**: `expo-dev-launcher` 58 calls an iOS 27.1 API, and Xcode 27.0 stops with "cannot find 'axisBehavior' in scope". On a Mac, CocoaPods needs a UTF-8 locale (P-35). `npm run ios` builds on a Mac with Xcode (no EAS build needed for your own iPhone); `npm run dev:emulator:native` runs Metro against the emulators. EAS: the project is `@zepira/plantkeeper-au`; `eas.json` follows the studio template (a channel per profile and a fingerprint runtime, L-B2, with no `expo-updates`). TestFlight builds use the `production` profile, built in the cloud with EAS's own Xcode. The first one runs interactively so an Apple sign-in can make the app's provisioning profile (L-B2); later ones run with `--non-interactive`.
- **One frame owns the insets** (L-L1 to L-L3): `react-native-safe-area-context` (`SafeAreaProvider` in `index.ts`) and `src/ui/Frame.tsx`, which keeps every phone page clear of the status bar, notch and home bar, puts the tab bar on the home-bar inset and moves the page up out of the keyboard (`KeyboardAvoidingView` on iOS). The desktop layout doesn't use it.
- **The phone reads the climate files from the live site** (`https://plantkeeper-67879.web.app/climate`): on the web they're relative to the page, which the phone doesn't have, so every postcode fell back to its state's capital.
- **iPad off** (`supportsTablet: false`) until the layouts are checked there (L-L11). **`ITSAppUsesNonExemptEncryption: false`** (L-B8).

## Consequences

- No new paid service and no server: reminders reach someone only if they've opened the app in the last four weeks. Server push stays possible later (it needs an ADR, a Cloud Function and device tokens).
- Before the App Store, Sign in with Apple is needed (App Review 4.8 when Google sign-in is offered) and an email link that opens the app. Both are M7. (Sign in with Apple: built 19 Dec 2026, ADR 0019.)
- Google sign-in on Android needs the signing key's SHA-1 on the Firebase Android app (L-W9) before it works there.
- `keep` (browser storage) is a no-op on the phone. That's fine while sign-in comes first: plans, gardens and plants are in Firestore. Anything else the phone must remember goes in AsyncStorage, as the reminder settings do.
- The ESLint boundary also keeps `@react-native-google-signin` inside `src/data/firestore/`.
