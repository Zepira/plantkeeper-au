# ADR 0019: Sign in with Apple on the iPhone app

- **Status:** accepted, 19 Dec 2026 (Alana: "yes, both" to a TestFlight build now and Sign in with Apple next; expo-crypto approved the same day).
- **Follows:** ADR 0002 (sign-in first), ADR 0007 (account deletion), ADR 0018 (the phone app; it lists Sign in with Apple as needed before the App Store).

## Context

The iPhone app offers Google sign-in. App Review guideline 4.8 rejects an app that offers a third-party sign-in without also offering one that keeps the email private and doesn't track, which Sign in with Apple does. Guideline 5.1.1(v) also asks that deleting an account revokes its Sign in with Apple token.

## Decision

- **iPhone only.** The web keeps Google and the emailed link; Android keeps Google. Sign in with Apple on the web would need an Apple Services ID and a return URL, for no review requirement.
- **Packages (Expo, `~` ranges):** `expo-apple-authentication` (Apple's sheet and its button) and `expo-crypto` (secure random bytes and SHA-256; the phone's JS engine has no secure random source of its own).
- **Through Firebase, like Google** (`src/data/firestore/platform.native.ts`): a one-time random value is hashed with SHA-256 and passed to Apple; Apple's signed token carries the hash; Firebase gets the token and the raw value (`OAuthProvider('apple.com')`, `signInWithCredential`), so a stolen token can't be replayed. Only the email scope is asked for; Apple may give a private relay address, which is fine (ADR 0002: we use email only to sign in).
- **The button is Apple's own** (`AppleAuthenticationButton`, "Continue with Apple", black, `src/ui/AppleButton.native.tsx`), shown first on the sign-in form, above Google. The web gets an empty `AppleButton.tsx`.
- **Deleting an account revokes Apple's token:** when the account has an `apple.com` provider, the phone asks Apple to confirm (a fresh authorisation code) and calls Firebase's `revokeAccessToken` before `deleteUser`. Closing Apple's sheet stops the deletion with a message.
- `app.json`: `ios.usesAppleSignIn: true` and the `expo-apple-authentication` plugin, which add the `com.apple.developer.applesignin` entitlement (checked with `expo config --type introspect`).

## Setup outside the code (Alana)

1. **Firebase console** (`plantkeeper-67879`) → Authentication → Sign-in method → add **Apple** and enable it. For the native iPhone flow no Services ID or key is needed. It adds an option to the shared project; it doesn't change the 2024 app.
2. **Apple Developer:** the app ID `com.zepiralabs.plantkeeper` needs the Sign in with Apple capability. EAS turns it on during the next interactive build ("sync capabilities"); otherwise tick it in Certificates, Identifiers & Profiles.

## Consequences

- Not testable on this Windows machine or the web: it needs an iPhone build (TestFlight or `npm run ios` on a Mac). The Auth emulator doesn't check Apple tokens.
- A person who signs in with Apple on the phone and Google on the web gets two accounts unless the emails match and Firebase links them; with Apple's private relay they won't match. Account linking is a later step.
- Still needed before the App Store (ADR 0018, PLAN M7): an emailed link that opens the app, the store listing and privacy answers, a privacy policy URL, monetisation decided, plant data verified.
