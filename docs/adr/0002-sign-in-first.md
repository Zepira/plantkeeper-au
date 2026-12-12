# ADR 0002: Sign in before anything else

- **Status:** accepted, 12 Dec 2026 (Alana's request after D1)
- **Departs from:** `docs/PLAN.md` §3 ("A signed-out trial keeps one garden on the device") and the studio's optional sign-in default (LEARNINGS L-F6).

## Context

D1 let people answer the welcome questions, tick foods, add their own plants and set prices while signed out, keeping it all in the browser until they chose to sign in. That loses data when someone switches device or clears the browser, and the household and price answers are exactly what people don't want to type twice. Alana asked for the usual app pattern: sign in first, so every setting is saved to the account from the first answer.

## Decision

- **The first screen is sign-in** (Google, or an emailed link), shown whenever Firebase is configured and nobody is signed in (`src/ui/SignInScreen.tsx`, `App.tsx`). Nothing else is reachable signed out.
- **After sign-in** the app loads the saved plan and the person's own plants before showing anything. With no saved plan, the welcome questions start, and the plan document is saved from the first answer (no longer only once a postcode is set).
- **Signing out** returns to the sign-in screen and clears this browser's copy, so the next person to sign in on the same device starts clean.
- Data paths are unchanged: `users/{uid}/plans/main` (answers, prices, plan) and `users/{uid}/plants/{id}`. The 2024 app's `users/{uid}` profile docs are still never written.
- Without a Firebase config (a fork, a test build) the app still runs signed out, keeping everything in the browser.
- **Local testing** uses the Firebase emulators: `npm run dev:emulator` (Auth and Firestore on `demo-plantkeeper`, our real rules), so sign-in can be tried without the live project.

## Consequences

- Every answer is on the account and on every device. No migration step is needed later.
- A first-time visitor can't look around before signing in. Start here and the welcome questions are the reward for signing in, so the sign-in screen has to say why (it does, in one line).
- Email-link sign-in is limited on the Spark plan (about 5 emails a day per Feed Shed's findings). With sign-in required, that limit bites sooner: lean on Google sign-in, add Apple for iOS (required by the App Store when Google is offered), and plan for Blaze with the A$5 budget alert before inviting many people (`docs/DATA-WATCH.md`).
- Store review (M7): apps that require an account must offer in-app account deletion (studio LEARNINGS L-ST4). Add it before the native release.
