import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth, GoogleAuthProvider, User, getAuth, isSignInWithEmailLink, onAuthStateChanged, sendSignInLinkToEmail,
  signInWithEmailLink, signInWithPopup, signOut as fbSignOut,
} from 'firebase/auth';
import { Firestore, collection, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import type { Plant } from '../domain/types';
import type { GardenInput } from '../domain/garden';

/*
 * Firebase: sign-in and saved gardens (Firestore), on the free Spark plan.
 *
 *   plantCatalogue/{id}        the plant table (public read; written only by scripts/seed-firestore.ts)
 *   users/{uid}/plans/{planId} a user's saved plan (only that user can read or write it)
 *
 * The project (plantkeeper-67879) also holds the 2024 PlantKeeper app's collections: users (profile docs),
 * userGardens, userPlants and plants (older format). This app never reads or writes those, so both can coexist.
 *
 * The web config below is not a secret: it identifies the project to the browser. Access is controlled by
 * firestore.rules. measurementId is left out on purpose (no analytics).
 */
const config = {
  apiKey: 'AIzaSyDoc-ySKA5K9ZQhrEfpGN-3eKhjwFlASo8',
  authDomain: 'plantkeeper-67879.firebaseapp.com',
  projectId: 'plantkeeper-67879',
  storageBucket: 'plantkeeper-67879.firebasestorage.app',
  messagingSenderId: '557631108634',
  appId: '1:557631108634:web:1997fc3ad86fad7eefc3a3',
};
export const firebaseReady = !!(config.apiKey && config.appId);

let app: FirebaseApp | null = null, auth: Auth | null = null, db: Firestore | null = null;
if (firebaseReady) {
  app = getApps()[0] ?? initializeApp(config);
  auth = getAuth(app);
  db = getFirestore(app);
}

/* ---------- Signing in ---------- */
export function useUser() {
  const [user, setUser] = useState<User | null>(auth?.currentUser ?? null);
  const [ready, setReady] = useState(!auth);
  useEffect(() => {
    if (!auth) return undefined;
    finishEmailLink().catch(() => undefined);
    return onAuthStateChanged(auth, u => { setUser(u); setReady(true); });
  }, []);
  return { user, ready };
}

export async function signInWithGoogle() {
  if (!auth) throw new Error('Sign-in is not set up yet.');
  await signInWithPopup(auth, new GoogleAuthProvider());
}

const EMAIL_KEY = 'plantkeeper-email-for-link';
/** Emails a one-tap sign-in link. No password to remember. */
export async function sendEmailLink(email: string) {
  if (!auth) throw new Error('Sign-in is not set up yet.');
  await sendSignInLinkToEmail(auth, email, { url: globalThis.location?.origin ?? 'https://plantkeeper-67879.web.app', handleCodeInApp: true });
  try { globalThis.localStorage?.setItem(EMAIL_KEY, email); } catch { /* not kept */ }
}
async function finishEmailLink() {
  const href = globalThis.location?.href;
  if (!auth || !href || !isSignInWithEmailLink(auth, href)) return;
  let email: string | null = null;
  try { email = globalThis.localStorage?.getItem(EMAIL_KEY) ?? null; } catch { email = null; }
  // Opened on another device: ask which address the link was sent to.
  if (!email) email = globalThis.prompt?.('Confirm your email address to finish signing in') ?? null;
  if (!email) return;
  await signInWithEmailLink(auth, email, href);
  try { globalThis.localStorage?.removeItem(EMAIL_KEY); globalThis.history?.replaceState(null, '', globalThis.location.pathname); } catch { /* fine */ }
}

export const signOut = () => (auth ? fbSignOut(auth) : Promise.resolve());

/* ---------- Saved gardens ---------- */
export interface SavedGarden {
  name: string;
  postcode: string;
  garden: GardenInput;
  selected: string[];
  counts: Record<string, number>;
}
const MAIN = 'main'; // one plan per person for now; the path allows more later

export async function loadGarden(uid: string): Promise<SavedGarden | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid, 'plans', MAIN));
  return snap.exists() ? (snap.data() as SavedGarden) : null;
}
export async function saveGarden(uid: string, g: SavedGarden) {
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'plans', MAIN), { ...g, updatedAt: serverTimestamp() }, { merge: true });
}

/* ---------- Plants ---------- */
/** The plant table from Firestore, if it has been seeded; otherwise null and the bundled table is used. */
export async function loadPlants(): Promise<Plant[] | null> {
  if (!db) return null;
  try {
    const snap = await getDocs(collection(db, 'plantCatalogue'));
    const list = snap.docs.map(d => d.data() as Plant).filter(p => p && p.id && p.temp);
    return list.length ? list : null;
  } catch { return null; }
}
