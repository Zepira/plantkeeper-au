/*
 * What the app talks to. Screens import from here, never from src/data/firestore (studio LEARNINGS L-F3).
 * Without a Firebase config the fake repository keeps the app working signed out.
 */
import { FakePlantKeeperRepository } from './fakeRepository';
import { firebaseReady, firestoreRepository } from './firestore';
import type { PlantKeeperRepository } from './repository';

export const repository: PlantKeeperRepository = firebaseReady ? firestoreRepository : new FakePlantKeeperRepository();
export { appleSignInOffered, deleteLogin, emailLinkOffered, firebaseReady, minutesSinceSignIn, sendEmailLink, signInWithApple, signInWithGoogle, signOut, useUser } from './firestore';
export type { PlantKeeperRepository, SavedPlan } from './repository';
