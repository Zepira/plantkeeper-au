import fs from 'node:fs';
import path from 'node:path';

import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

/*
 * The rules in firestore.rules (our NEW blocks only; merged into the shared project's rules by hand, docs/DEPLOY.md).
 * Runs on the emulator: npm run test:rules.
 */
let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-plantkeeper',
    firestore: { rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8085 },
  });
});
afterAll(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const plan = { name: 'My garden', postcode: '3175', garden: { kind: 'bed', size: 3, sill: 90, pot: 30, pots: 3 }, selected: ['tomato'], counts: { tomato: 1 } };
const as = (uid: string | null) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();

describe('plantCatalogue', () => {
  it('anyone can read it', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'plantCatalogue/tomato'), { id: 'tomato' }));
    await assertSucceeds(getDoc(doc(as(null), 'plantCatalogue/tomato')));
  });
  it('nobody writes it from the app', async () => {
    await assertFails(setDoc(doc(as('ann'), 'plantCatalogue/tomato'), { id: 'tomato' }));
  });
});

describe('users/{uid}/plans', () => {
  it('the owner reads and writes their plan', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), plan));
    await assertSucceeds(getDoc(doc(as('ann'), 'users/ann/plans/main')));
  });
  it('nobody else reads or writes it', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'users/ann/plans/main'), plan));
    await assertFails(getDoc(doc(as('bob'), 'users/ann/plans/main')));
    await assertFails(getDoc(doc(as(null), 'users/ann/plans/main')));
    await assertFails(setDoc(doc(as('bob'), 'users/ann/plans/main'), plan));
  });
  it('keeps what they usually pay as a map', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, prices: { tomato: { aud: 8, per: 'kg', updatedOn: '2026-12-12' } } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, prices: ['tomato'] }));
  });
  it('refuses unknown keys and a long postcode', async () => {
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, admin: true }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, postcode: '30000' }));
  });
});

describe('the 2024 app\'s data', () => {
  // Not ours: our rules file grants nothing there (the console keeps the 2024 app's own rules).
  it.each(['users/ann', 'userGardens/g1', 'userPlants/p1', 'plants/tomato'])('%s is untouched by our rules', async p => {
    await assertFails(getDoc(doc(as('ann'), p)));
    await assertFails(setDoc(doc(as('ann'), p), { x: 1 }));
  });
});
