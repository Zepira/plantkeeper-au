import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
// @ts-expect-error getReactNativePersistence is only in firebase/auth's React Native build, which Metro picks; tsc reads the web types.
import { GoogleAuthProvider, getAuth, getReactNativePersistence, initializeAuth, signInWithCredential } from 'firebase/auth';
import { Linking } from 'react-native';
import { type Auth, type FirebaseApp } from './sdk';

/*
 * Sign-in on iOS and Android (G6, ADR 0018): the same Firebase JS SDK as the web, with native Google sign-in for the
 * token, and the session kept in AsyncStorage so people stay signed in.
 *
 * The client ids are not secrets: they identify the app to Google, and ship inside it. The web client is the one Firebase
 * checks Google tokens against; the iOS client was made with the iOS app in the Firebase project (com.zepiralabs.plantkeeper).
 * Android's own client needs the signing key's SHA-1 on the Firebase Android app before Google sign-in works there.
 */
GoogleSignin.configure({
  webClientId: '557631108634-2r24evaaaaigmm9cbtusvtmt15d4t63j.apps.googleusercontent.com',
  iosClientId: '557631108634-enrddhurp64i47lqkt4i03s231rf5d8q.apps.googleusercontent.com',
});

/**
 * An emailed link has to open the app, which needs app links on the hosting domain (a later step). Until then the phone
 * offers it only on the emulator, whose link comes back through the plantkeeper:// scheme.
 */
export const emailLinkOffered = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR === '1';

export function makeAuth(app: FirebaseApp): Auth {
  // A reload in development runs this again; Auth can only be set up once per app.
  try { return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }) as Auth; } catch { return getAuth(app); }
}

export async function googleSignIn(auth: Auth): Promise<void> {
  await GoogleSignin.hasPlayServices();
  const res = await GoogleSignin.signIn();
  if (!isSuccessResponse(res)) return; // They closed the Google sheet.
  const token = res.data.idToken;
  if (!token) throw new Error('Google didn\'t give us a sign-in token. Try again.');
  await signInWithCredential(auth, GoogleAuthProvider.credential(token));
}

export const linkTarget = (): string => 'plantkeeper://signin';

const EMAIL_KEY = 'plantkeeper-email-for-link';
export const keepEmail = (email: string): Promise<void> => AsyncStorage.setItem(EMAIL_KEY, email);
export const takeEmail = (): Promise<string | null> => AsyncStorage.getItem(EMAIL_KEY);
export const askEmail = (): string | null => null;
export const forgetLink = (): Promise<void> => AsyncStorage.removeItem(EMAIL_KEY);

export const openingLink = (): Promise<string | null> => Linking.getInitialURL().then(u => u ?? null);
export function onLink(cb: (link: string) => void): () => void {
  const sub = Linking.addEventListener('url', e => cb(e.url));
  return () => sub.remove();
}

/** Signing out of Firebase on the phone also forgets the Google account, so the next sign-in can pick another. */
export const afterSignOut = (): Promise<unknown> => GoogleSignin.signOut().catch(() => undefined);
