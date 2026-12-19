import { type Auth, type FirebaseApp } from './sdk';
import { GoogleAuthProvider, getAuth, signInWithPopup } from 'firebase/auth';

/*
 * What sign-in does differently on the web and on the phone (G6, ADR 0018). Metro picks platform.native.ts on iOS
 * and Android; the web, the tests and the typecheck use this file.
 */

/** Email links come back to the website, so the web always offers them. */
export const emailLinkOffered = true;

export const makeAuth = (app: FirebaseApp): Auth => getAuth(app);

export async function googleSignIn(auth: Auth): Promise<void> {
  await signInWithPopup(auth, new GoogleAuthProvider());
}

/** Sign in with Apple is offered on iPhone only (ADR 0019). */
export const appleSignInOffered = false;
export async function appleSignIn(_auth: Auth): Promise<void> {
  throw new Error('Sign in with Apple is on the iPhone app.');
}

/** Nothing to revoke on the web: Apple sign-in is iPhone only. */
export const appleRevoke = async (_auth: Auth): Promise<void> => undefined;

/** Where an emailed link brings the person back to: this site, keeping the account-deletion link (?delete). */
export function linkTarget(): string {
  const back = /[?&]delete\b/.test(globalThis.location?.search ?? '') ? '/?delete' : '';
  return `${globalThis.location?.origin ?? 'https://plantkeeper-67879.web.app'}${back}`;
}

const EMAIL_KEY = 'plantkeeper-email-for-link';
export async function keepEmail(email: string): Promise<void> {
  try { globalThis.localStorage?.setItem(EMAIL_KEY, email); } catch { /* not kept */ }
}
export async function takeEmail(): Promise<string | null> {
  try { return globalThis.localStorage?.getItem(EMAIL_KEY) ?? null; } catch { return null; }
}
/** Opened on another device: ask which address the link was sent to. */
export const askEmail = (): string | null => globalThis.prompt?.('Confirm your email address to finish signing in') ?? null;
export async function forgetLink(): Promise<void> {
  try { globalThis.localStorage?.removeItem(EMAIL_KEY); globalThis.history?.replaceState(null, '', globalThis.location.pathname); } catch { /* fine */ }
}

/** The link the app was opened with, if any. */
export async function openingLink(): Promise<string | null> {
  return globalThis.location?.href ?? null;
}
/** Links that arrive while the app is open: none on the web (the link opens a new page). */
export const onLink = (_cb: (link: string) => void): (() => void) => () => undefined;
export const afterSignOut = (): Promise<unknown> => Promise.resolve();
