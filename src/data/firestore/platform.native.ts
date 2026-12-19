import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
// @ts-expect-error getReactNativePersistence is only in firebase/auth's React Native build, which Metro picks; tsc reads the web types.
import { GoogleAuthProvider, OAuthProvider, getAuth, getReactNativePersistence, initializeAuth, revokeAccessToken, signInWithCredential } from 'firebase/auth';
import { Linking, Platform } from 'react-native';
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

/**
 * Sign in with Apple, on iPhone (App Review 4.8: an app offering Google sign-in must offer it too; ADR 0019). Apple signs
 * a token carrying the SHA-256 of a one-time random value; Firebase checks it against the raw value, so a token can't be
 * replayed. Apple gives the email (or a private relay address) and, the first time only, the name; we keep neither
 * beyond what Firebase Auth holds.
 */
export const appleSignInOffered = Platform.OS === 'ios';

export async function appleSignIn(auth: Auth): Promise<void> {
  const raw = Array.from(Crypto.getRandomBytes(32), b => b.toString(16).padStart(2, '0')).join('');
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
  let res: AppleAuthentication.AppleAuthenticationCredential;
  try {
    res = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return; // They closed the Apple sheet.
    throw e;
  }
  if (!res.identityToken) throw new Error('Apple didn\'t give us a sign-in token. Try again.');
  await signInWithCredential(auth, new OAuthProvider('apple.com').credential({ idToken: res.identityToken, rawNonce: raw }));
}

/**
 * Deleting an account that signs in with Apple also revokes Apple's token (App Review 5.1.1(v)): Apple asks the person to
 * confirm, which gives a fresh authorisation code for Firebase to revoke. Closing the sheet stops the deletion.
 */
export async function appleRevoke(auth: Auth): Promise<void> {
  let res: AppleAuthentication.AppleAuthenticationCredential;
  try {
    res = await AppleAuthentication.signInAsync({ requestedScopes: [] });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') throw new Error('Confirm with Apple to delete your account.');
    throw e;
  }
  if (!res.authorizationCode) throw new Error('Apple didn\'t confirm. Try again.');
  await revokeAccessToken(auth, res.authorizationCode);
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
