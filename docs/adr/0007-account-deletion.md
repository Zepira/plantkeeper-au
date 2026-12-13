# ADR 0007: Deleting an account removes this app's data and the shared login

- **Status:** accepted, 13 Dec 2026 (chosen by Alana)
- **Follows:** ADR 0002 (sign-in first) and studio LEARNINGS L-ST4 (in-app account deletion plus a web page, at launch).

## Context

Sign-in is required, so App Store and Google Play require a way to delete the account inside the app, and Google Play also needs a web link. The Firebase project, and with it Firebase Auth, is shared with the 2024 PlantKeeper app. Deleting the Auth user therefore also ends that person's login to the older app, whose data (`users/{uid}`, `userGardens`, `userPlants`) this app must never touch.

## Decision

- **Delete everything this app keeps, then the login.** `repository.deleteAllData(uid)` removes, in this order:
  1. every `users/{uid}/gardens/{id}`, read raw so unreadable documents go too, with its `plantings`, `tasks`, `journal` and `harvests`
  2. every `users/{uid}/plans/*` and `users/{uid}/plants/*` document

  It never deletes `users/{uid}` itself. Then `deleteLogin()` deletes the Firebase Auth user.
- **The screen says what goes,** including that the older app's sign-in ends too and its data isn't deleted here (ask us). It's confirmed by typing DELETE. Nothing saves while deletion runs.
- **Fresh sign-in:** Firebase only deletes a login soon after signing in. If the last sign-in is more than 4 minutes old, the screen asks the person to sign in again first. A pending flag (`plantkeeper-au-delete-pending`, the uid) brings them straight back to the screen. If Firebase still refuses (`auth/requires-recent-login`), the data is already gone, so the flag is set, they're signed out, and the screen comes back after the next sign-in.
- **Web link:** `https://<site>/?delete` opens the same screen after sign-in. Google sign-in and email-link sign-in both keep the `?delete`.
- Afterwards the sign-in screen says the account was deleted, and this app's browser copies are cleared.

## Consequences

- Someone who used both apps loses the older app's login. The older app's data stays without an account until someone removes it by hand. Requests go through support.
- The rules already let the owner delete each of these documents. A rules test checks the whole sequence, and that `users/{uid}` can't be deleted through our rules.
- The deletion link for the store listings is the live site with `?delete` (docs/DEPLOY.md).
