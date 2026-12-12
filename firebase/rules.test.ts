import fs from 'node:fs';
import path from 'node:path';

import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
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

describe('users/{uid}/plants', () => {
  const plant = { id: 'own-black-krim-tomato', schemaVersion: 2, identity: { names: { au: 'Black Krim tomato' } }, provenance: { verified: false } };
  it('the owner adds, reads and deletes their own plants', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plants/own-black-krim-tomato'), plant));
    await assertSucceeds(getDoc(doc(as('ann'), 'users/ann/plants/own-black-krim-tomato')));
    await assertSucceeds(deleteDoc(doc(as('ann'), 'users/ann/plants/own-black-krim-tomato')));
  });
  it('nobody else can see them', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'users/ann/plants/own-black-krim-tomato'), plant));
    await assertFails(getDoc(doc(as('bob'), 'users/ann/plants/own-black-krim-tomato')));
    await assertFails(setDoc(doc(as('bob'), 'users/ann/plants/own-black-krim-tomato'), plant));
  });
  it('refuses ids that aren\'t own-…, mismatched ids, unknown keys and self-verification', async () => {
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plants/tomato'), { ...plant, id: 'tomato' }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plants/own-x'), plant));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plants/own-black-krim-tomato'), { ...plant, admin: true }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plants/own-black-krim-tomato'), { ...plant, provenance: { verified: true } }));
  });
});

describe('users/{uid}/gardens', () => {
  const garden = { id: 'garden-1', name: 'My garden', postcode: '3175', northDeg: 0, areas: { 'bed-1': { id: 'bed-1', kind: 'bed', shape: 'rect', widthCm: 240, lengthCm: 120, x: 0, y: 0, rotation: 0 } } };
  it('the owner keeps gardens with their areas', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), garden));
    await assertSucceeds(getDoc(doc(as('ann'), 'users/ann/gardens/garden-1')));
    await assertSucceeds(deleteDoc(doc(as('ann'), 'users/ann/gardens/garden-1')));
  });
  it('nobody else can see or change them', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'users/ann/gardens/garden-1'), garden));
    await assertFails(getDoc(doc(as('bob'), 'users/ann/gardens/garden-1')));
    await assertFails(setDoc(doc(as('bob'), 'users/ann/gardens/garden-1'), garden));
  });
  it('refuses mismatched ids, unknown keys, no name and areas that aren\'t a map', async () => {
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-2'), garden));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, owner: 'bob' }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, name: '' }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, areas: [] }));
  });
  it('lets the plan remember the open garden and area', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, gardenId: 'garden-1', areaId: 'bed-1' }));
  });
});

describe('users/{uid}/gardens/{gardenId}/plantings', () => {
  const path = 'users/ann/gardens/garden-1/plantings/tomato-1';
  const planting = { id: 'tomato-1', areaId: 'bed-1', plantId: 'tomato', method: 'seedling', plantedOn: '2026-10-25', spots: [{ x: 0, y: 0, pinned: false }], count: 1 };
  it('the owner keeps the plants in their beds', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), path), planting));
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1/plantings/radish-1'), { id: 'radish-1', areaId: 'bed-1', plantId: 'radish', method: 'direct seed', plantedOn: '2026-10-25', patch: { x: 0, y: 0, w: 30, h: 30, pinned: false }, count: 16 }));
    await assertSucceeds(getDoc(doc(as('ann'), path)));
    await assertSucceeds(deleteDoc(doc(as('ann'), path)));
  });
  it('nobody else can see or change them', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), path), planting));
    await assertFails(getDoc(doc(as('bob'), path)));
    await assertFails(setDoc(doc(as('bob'), path), planting));
  });
  it('refuses mismatched ids, unknown keys, missing fields, bad dates and counts', async () => {
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1/plantings/tomato-2'), planting));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, owner: 'bob' }));
    const { plantId: _drop, ...noPlant } = planting;
    await assertFails(setDoc(doc(as('ann'), path), noPlant));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, plantedOn: 'spring' }));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, count: 0 }));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, spots: 'here' }));
  });
});

describe('plan stagger setting', () => {
  it('is a yes or no', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, stagger: false }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, stagger: 'often' }));
  });
  it('remembers that the plan\'s plants were placed in a bed (M2), as a yes or no', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, placed: true }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, placed: 'yes' }));
  });
});

describe('plan answers', () => {
  it('keeps the welcome answers as a map', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, answers: { experience: 'none', foods: { tomato: 'loads' } } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, answers: 'none' }));
  });
});

describe('the 2024 app\'s data', () => {
  // Not ours: our rules file grants nothing there (the console keeps the 2024 app's own rules).
  it.each(['users/ann', 'userGardens/g1', 'userPlants/p1', 'plants/tomato'])('%s is untouched by our rules', async p => {
    await assertFails(getDoc(doc(as('ann'), p)));
    await assertFails(setDoc(doc(as('ann'), p), { x: 1 }));
  });
});
