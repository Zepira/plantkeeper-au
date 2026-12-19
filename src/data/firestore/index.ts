import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth, User, connectAuthEmulator, isSignInWithEmailLink, onAuthStateChanged, sendSignInLinkToEmail,
  deleteUser, signInWithEmailLink, signOut as fbSignOut,
} from 'firebase/auth';
import { Firestore, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { FirebaseStorage, StorageReference, connectStorageEmulator, deleteObject, getDownloadURL, getStorage, listAll, ref, uploadBytes } from 'firebase/storage';
import { useEffect, useState } from 'react';
import { Garden } from '../../domain/gardenMap';
import { HarvestEntry } from '../../domain/harvests';
import { JournalEntry } from '../../domain/journal';
import { Planting } from '../../domain/plantings';
import { TaskDoc } from '../../domain/today';
import { PlantRecord, parseCatalogueRecord } from '../../domain/schema';
import { afterSignOut, appleRevoke, appleSignIn, appleSignInOffered, askEmail, emailLinkOffered, forgetLink, googleSignIn, keepEmail, linkTarget, makeAuth, onLink, openingLink, takeEmail } from './platform';
import { type PlantKeeperRepository, type SavedPlan, PLAN_MAX_BYTES, PLAN_TYPES, planFolder } from '../repository';

/*
 * The Firebase adapter: sign-in, and the Firestore PlantKeeperRepository, on the free Spark plan.
 * Only this folder imports Firebase (studio LEARNINGS L-F3; ESLint enforces it).
 *
 *   plantCatalogue/{id}        the plant table (public read; written only by scripts/seed-firestore.ts)
 *   users/{uid}/plans/{planId} a user's saved plan (only that user can read or write it)
 *   users/{uid}/plants/{id}    their own plants
 *   users/{uid}/gardens/{id}   their gardens, with areas (M1), and under each: plantings/{id} (M2), tasks/{id} and
 *                              journal/{id} (M3)
 *                              harvests/{id} (M5)
 *
 * Cloud Storage (Blaze plan, ADR 0011): plantkeeper-au/users/{uid}/gardens/{id}/plan-{time}.{jpg,png,webp}, a garden's
 * plan image. Our own prefix keeps clear of any files the 2024 app has; storage.rules guards it.
 *
 * The project (plantkeeper-67879) also holds the 2024 PlantKeeper app's collections: users (profile docs),
 * userGardens, userPlants and plants (older format). This app never reads or writes those, so both can coexist.
 *
 * The web config below is not a secret: it identifies the project to the browser. Access is controlled by
 * firestore.rules and storage.rules. measurementId is left out on purpose (no analytics).
 */
/** Firestore allows 500 writes in a batch. */
const BATCH = 400;

const config = {
  apiKey: 'AIzaSyDoc-ySKA5K9ZQhrEfpGN-3eKhjwFlASo8',
  authDomain: 'plantkeeper-67879.firebaseapp.com',
  projectId: 'plantkeeper-67879',
  storageBucket: 'plantkeeper-67879.firebasestorage.app',
  messagingSenderId: '557631108634',
  appId: '1:557631108634:web:1997fc3ad86fad7eefc3a3',
};
export const firebaseReady = !!(config.apiKey && config.appId);

/*
 * Local testing: `npm run dev:emulator` sets EXPO_PUBLIC_FIREBASE_EMULATOR=1, and the app talks to the Auth,
 * Firestore and Storage emulators on the demo project demo-plantkeeper instead of the real one (nothing leaves the machine).
 */
const EMULATOR = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR === '1';
let app: FirebaseApp | null = null, auth: Auth | null = null, db: Firestore | null = null, files: FirebaseStorage | null = null;
if (firebaseReady) {
  app = getApps()[0] ?? initializeApp(EMULATOR ? { ...config, projectId: 'demo-plantkeeper' } : config);
  auth = makeAuth(app);
  db = getFirestore(app);
  files = getStorage(app);
  if (EMULATOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8085);
    connectStorageEmulator(files, '127.0.0.1', 9199);
  }
}

/** Deletes every file under a Storage folder, sub-folders too. */
async function deleteFolder(folder: StorageReference): Promise<void> {
  const list = await listAll(folder);
  for (const f of list.items) await deleteObject(f);
  for (const sub of list.prefixes) await deleteFolder(sub);
}

/* ---------- Signing in ---------- */
export function useUser() {
  const [user, setUser] = useState<User | null>(auth?.currentUser ?? null);
  const [ready, setReady] = useState(!auth);
  useEffect(() => {
    if (!auth) return undefined;
    openingLink().then(l => (l ? finishEmailLink(l) : undefined)).catch(() => undefined);
    const stopLinks = onLink(l => { finishEmailLink(l).catch(() => undefined); });
    const stopAuth = onAuthStateChanged(auth, u => { setUser(u); setReady(true); });
    return () => { stopLinks(); stopAuth(); };
  }, []);
  return { user, ready };
}

export async function signInWithGoogle() {
  if (!auth) throw new Error('Sign-in is not set up yet.');
  await googleSignIn(auth);
}

export async function signInWithApple() {
  if (!auth) throw new Error('Sign-in is not set up yet.');
  await appleSignIn(auth);
}

/** Whether this platform offers Sign in with Apple (iPhone: ADR 0019). */
export { appleSignInOffered };

/** Whether this platform can finish an emailed link (the phone can't yet: ADR 0018). */
export { emailLinkOffered };

/** Emails a one-tap sign-in link. No password to remember. */
export async function sendEmailLink(email: string) {
  if (!auth) throw new Error('Sign-in is not set up yet.');
  await sendSignInLinkToEmail(auth, email, { url: linkTarget(), handleCodeInApp: true });
  await keepEmail(email);
}
async function finishEmailLink(link: string) {
  if (!auth || !isSignInWithEmailLink(auth, link)) return;
  const email = (await takeEmail()) ?? askEmail();
  if (!email) return;
  await signInWithEmailLink(auth, email, link);
  await forgetLink();
}

export const signOut = async () => { if (auth) { await fbSignOut(auth); await afterSignOut(); } };

/** Minutes since the person last signed in: Firebase only deletes a login after a recent sign-in (about 5 minutes). */
export function minutesSinceSignIn(): number {
  const t = auth?.currentUser?.metadata.lastSignInTime;
  return t ? (Date.now() - Date.parse(t)) / 60_000 : Infinity;
}

/**
 * Deletes the signed-in person's login (Firebase Auth). The login is shared with the 2024 app, so it ends that
 * login too (ADR 0007). 'sign in again' when Firebase wants a fresher sign-in first.
 */
export async function deleteLogin(): Promise<'done' | 'sign in again'> {
  const u = auth?.currentUser;
  if (!u) return 'done';
  try {
    // Signed in with Apple (on iPhone): revoke Apple's token first (ADR 0019).
    if (auth && appleSignInOffered && u.providerData.some(p => p.providerId === 'apple.com')) await appleRevoke(auth);
    await deleteUser(u);
    return 'done';
  } catch (e) {
    if ((e as { code?: string }).code === 'auth/requires-recent-login') return 'sign in again';
    throw e;
  }
}

/* ---------- The repository ---------- */
const MAIN = 'main'; // one plan per person for now; the path allows more later

export const firestoreRepository: PlantKeeperRepository = {
  async loadCatalogue() {
    if (!db) return null;
    try {
      const snap = await getDocs(collection(db, 'plantCatalogue'));
      // Only food-garden records (schema v2 or v3) that validate; ornamentals (for the garden bed planner) and older
      // docs are ignored, and the bundled copy is used if nothing is left.
      const list = snap.docs.map(d => PlantRecord.safeParse(d.data())).filter(r => r.success).map(r => r.data);
      return list.length ? list : null;
    } catch { return null; }
  },
  async loadPlan(uid) {
    if (!db) return null;
    const snap = await getDoc(doc(db, 'users', uid, 'plans', MAIN));
    return snap.exists() ? (snap.data() as SavedPlan) : null;
  },
  async savePlan(uid, plan) {
    if (!db) return;
    await setDoc(doc(db, 'users', uid, 'plans', MAIN), { ...plan, updatedAt: serverTimestamp() }, { merge: true });
  },
  async listUserPlants(uid) {
    if (!db) return [];
    const snap = await getDocs(collection(db, 'users', uid, 'plants'));
    return snap.docs.map(d => parseCatalogueRecord(d.data())).filter(r => r.success).map(r => r.data!);
  },
  async saveUserPlant(uid, plant) {
    if (!db) return;
    await setDoc(doc(db, 'users', uid, 'plants', plant.id), JSON.parse(JSON.stringify(plant)));
  },
  async deleteUserPlant(uid, id) {
    if (!db) return;
    await deleteDoc(doc(db, 'users', uid, 'plants', id));
  },
  async listGardens(uid) {
    if (!db) return [];
    const snap = await getDocs(collection(db, 'users', uid, 'gardens'));
    return snap.docs.map(d => Garden.safeParse(d.data())).filter(r => r.success).map(r => r.data);
  },
  async saveGarden(uid, garden) {
    if (!db) return;
    await setDoc(doc(db, 'users', uid, 'gardens', garden.id), { ...JSON.parse(JSON.stringify(garden)), updatedAt: serverTimestamp() });
  },
  async deleteGarden(uid, id) {
    if (!db) return;
    // Firestore doesn't delete sub-collections with their document: remove plantings, tasks, journal and harvests first.
    for (const sub of ['plantings', 'tasks', 'journal', 'harvests']) {
      const docs = (await getDocs(collection(db, 'users', uid, 'gardens', id, sub))).docs;
      for (let i = 0; i < docs.length; i += BATCH) {
        const batch = writeBatch(db);
        docs.slice(i, i + BATCH).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', uid, 'gardens', id));
    // And its plan images.
    if (files) await deleteFolder(ref(files, planFolder(uid, id)));
  },
  async savePlanImage(uid, gardenId, image) {
    if (!files) throw new Error('Saving pictures is not set up yet.');
    const ext = PLAN_TYPES[image.type];
    if (!ext || image.size > PLAN_MAX_BYTES) throw new Error('A plan image must be a JPEG, PNG or WebP of at most 3 MB.');
    const path = `${planFolder(uid, gardenId)}/plan-${Date.now()}.${ext}`;
    await uploadBytes(ref(files, path), image, { contentType: image.type });
    return path;
  },
  async planImageUrl(path) {
    if (!files) return null;
    try { return await getDownloadURL(ref(files, path)); } catch { return null; }
  },
  async deletePlanImage(path) {
    if (!files) return;
    try { await deleteObject(ref(files, path)); } catch { /* already gone */ }
  },
  async deleteAllData(uid) {
    if (!db) return;
    // Every garden (read raw, so a document this version can't parse still goes), then plans and own plants.
    // Never users/{uid} itself: that document belongs to the 2024 app.
    for (const g of (await getDocs(collection(db, 'users', uid, 'gardens'))).docs) await this.deleteGarden(uid, g.id);
    for (const sub of ['plans', 'plants']) {
      const docs = (await getDocs(collection(db, 'users', uid, sub))).docs;
      for (let i = 0; i < docs.length; i += BATCH) {
        const batch = writeBatch(db);
        docs.slice(i, i + BATCH).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
    }
    // Any of their files left over (a plan image from a garden whose document had already gone).
    if (files) await deleteFolder(ref(files, `plantkeeper-au/users/${uid}`));
  },
  async listPlantings(uid, gardenId) {
    if (!db) return [];
    const snap = await getDocs(collection(db, 'users', uid, 'gardens', gardenId, 'plantings'));
    return snap.docs.map(d => Planting.safeParse(d.data())).filter(r => r.success).map(r => r.data);
  },
  async listTasks(uid, gardenId) {
    if (!db) return [];
    const snap = await getDocs(collection(db, 'users', uid, 'gardens', gardenId, 'tasks'));
    return snap.docs.map(d => TaskDoc.safeParse(d.data())).filter(r => r.success).map(r => r.data);
  },
  async saveTasks(uid, gardenId, changed, removed) {
    if (!db) return;
    const ops = [...changed.map(t => ({ t })), ...removed.map(id => ({ id }))];
    for (let i = 0; i < ops.length; i += BATCH) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + BATCH)) {
        if ('t' in op) batch.set(doc(db, 'users', uid, 'gardens', gardenId, 'tasks', op.t.id), { ...JSON.parse(JSON.stringify(op.t)), updatedAt: serverTimestamp() });
        else batch.delete(doc(db, 'users', uid, 'gardens', gardenId, 'tasks', op.id));
      }
      await batch.commit();
    }
  },
  async listJournal(uid, gardenId) {
    if (!db) return [];
    const snap = await getDocs(collection(db, 'users', uid, 'gardens', gardenId, 'journal'));
    return snap.docs.map(d => JournalEntry.safeParse(d.data())).filter(r => r.success).map(r => r.data);
  },
  async saveJournalEntry(uid, gardenId, entry) {
    if (!db) return;
    await setDoc(doc(db, 'users', uid, 'gardens', gardenId, 'journal', entry.id), { ...JSON.parse(JSON.stringify(entry)), updatedAt: serverTimestamp() });
  },
  async deleteJournalEntry(uid, gardenId, id) {
    if (!db) return;
    await deleteDoc(doc(db, 'users', uid, 'gardens', gardenId, 'journal', id));
  },
  async listHarvests(uid, gardenId) {
    if (!db) return [];
    const snap = await getDocs(collection(db, 'users', uid, 'gardens', gardenId, 'harvests'));
    return snap.docs.map(d => HarvestEntry.safeParse(d.data())).filter(r => r.success).map(r => r.data);
  },
  async saveHarvest(uid, gardenId, entry) {
    if (!db) return;
    await setDoc(doc(db, 'users', uid, 'gardens', gardenId, 'harvests', entry.id), { ...JSON.parse(JSON.stringify(entry)), updatedAt: serverTimestamp() });
  },
  async deleteHarvest(uid, gardenId, id) {
    if (!db) return;
    await deleteDoc(doc(db, 'users', uid, 'gardens', gardenId, 'harvests', id));
  },
  async savePlantings(uid, gardenId, changed, removed) {
    if (!db) return;
    const ops = [...changed.map(p => ({ p })), ...removed.map(id => ({ id }))];
    for (let i = 0; i < ops.length; i += BATCH) {
      const batch = writeBatch(db);
      for (const op of ops.slice(i, i + BATCH)) {
        if ('p' in op) batch.set(doc(db, 'users', uid, 'gardens', gardenId, 'plantings', op.p.id), { ...JSON.parse(JSON.stringify(op.p)), updatedAt: serverTimestamp() });
        else batch.delete(doc(db, 'users', uid, 'gardens', gardenId, 'plantings', op.id));
      }
      await batch.commit();
    }
  },
};
