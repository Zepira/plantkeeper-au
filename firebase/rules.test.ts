import fs from 'node:fs';
import path from 'node:path';

import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

/*
 * The rules in firestore.rules and storage.rules (our NEW blocks only; merged into the shared project's rules by hand, docs/DEPLOY.md).
 * Runs on the emulator: npm run test:rules.
 */
let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-plantkeeper',
    firestore: { rules: fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8085 },
    storage: { rules: fs.readFileSync(path.join(__dirname, '..', 'storage.rules'), 'utf8'), host: '127.0.0.1', port: 9199 },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => { await env.clearFirestore(); await env.clearStorage(); });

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
  it('keeps what they spent as a list', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, costs: [{ id: 'c-1', label: 'Potting mix', aud: 39.95, date: '2026-12-17' }] }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, costs: { 'c-1': 39.95 } }));
  });
  it('keeps the Shed’s ticked items as a list', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, shed: ['mix:pots', 'container:pot:40'] }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, shed: 'mix:pots' }));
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
  it('keeps garden plants cared for by their kind (schema v4, G4), and no other version', async () => {
    const shrub = { id: 'own-mystery-shrub', schemaVersion: 4, identity: { names: { au: 'Mystery shrub' }, kind: 'shrub' }, glance: {}, look: {}, provenance: { verified: false } };
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plants/own-mystery-shrub'), shrub));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plants/own-mystery-shrub'), { ...shrub, schemaVersion: 3 }));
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
  it('keeps where the plan image lies, pointing only into the owner’s own garden folder', async () => {
    const planImage = { path: 'plantkeeper-au/users/ann/gardens/garden-1/plan-1734000000000.jpg', pxW: 2000, pxH: 1500, x: 0, y: 0, widthCm: 1800, rotation: 0, opacity: 0.6, locked: false };
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, plan: planImage }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, plan: { ...planImage, path: 'plantkeeper-au/users/bob/gardens/garden-1/plan-1.jpg' } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, plan: { ...planImage, path: 'plantkeeper-au/users/ann/gardens/garden-2/plan-1.jpg' } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, plan: 'a picture' }));
  });
  it('keeps where the garden is as a latitude and longitude, and nothing else in it', async () => {
    const site = { lat: -37.8136, lon: 144.9631, x: 500, y: 300, opacity: 1, shown: true };
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, site }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, site: { ...site, address: '12 Example St' } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, site: { ...site, lat: 'Melbourne' } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, site: { ...site, lat: -120 } }));
  });
  it('keeps the day the plan was confirmed, as a date', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, confirmedOn: '2026-12-18' }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, confirmedOn: true }));
  });
  it('keeps places that aren\'t drawn (G4), as a map', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, places: { 'place-1': { id: 'place-1', name: 'Front bed' } } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/gardens/garden-1'), { ...garden, places: ['Front bed'] }));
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
  it('can be ticked planted (ADR 0013), with a true or false only', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), path), { ...planting, planted: true }));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, planted: 'yes' }));
  });
  it('keeps its height and whether its age is a guess (G4)', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), path), { ...planting, areaId: 'place-1', heightCm: 40, about: true }));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, heightCm: 'small' }));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, heightCm: 0 }));
    await assertSucceeds(setDoc(doc(as('ann'), path), { ...planting, addedOn: '2026-12-19' }));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, addedOn: 'today' }));
    await assertFails(setDoc(doc(as('ann'), path), { ...planting, about: 'roughly' }));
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

describe('users/{uid}/gardens/{gardenId}/tasks', () => {
  const tick = { id: 't-tomato-1--water--2026-11-20', custom: false, doneOn: '2026-11-20' };
  const own = { id: 'c-1', custom: true, title: 'Fix the tap', due: '2026-11-20', repeat: 'weekly' };
  const at = (id: string) => `users/ann/gardens/garden-1/tasks/${id}`;
  it('the owner keeps ticks, snoozes and their own jobs', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), at(tick.id)), tick));
    await assertSucceeds(setDoc(doc(as('ann'), at(tick.id)), { ...tick, snoozedTo: '2026-11-27' }));
    await assertSucceeds(setDoc(doc(as('ann'), at('c-1')), own));
    await assertSucceeds(getDoc(doc(as('ann'), at('c-1'))));
    await assertSucceeds(deleteDoc(doc(as('ann'), at('c-1'))));
  });
  it('nobody else can see or change them', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), at('c-1')), own));
    await assertFails(getDoc(doc(as('bob'), at('c-1'))));
    await assertFails(setDoc(doc(as('bob'), at('c-1')), own));
  });
  it('refuses mismatched ids, unknown keys, bad dates, no title and odd repeats', async () => {
    await assertFails(setDoc(doc(as('ann'), at('c-2')), own));
    await assertFails(setDoc(doc(as('ann'), at('c-1')), { ...own, owner: 'bob' }));
    await assertFails(setDoc(doc(as('ann'), at(tick.id)), { ...tick, doneOn: 'today' }));
    await assertFails(setDoc(doc(as('ann'), at('c-1')), { ...own, title: '' }));
    await assertFails(setDoc(doc(as('ann'), at('c-1')), { ...own, repeat: 'daily' }));
    await assertFails(setDoc(doc(as('ann'), at('c-1')), { ...own, custom: 'yes' }));
  });
});

describe('users/{uid}/gardens/{gardenId}/journal', () => {
  const entry = { id: 'j-2026-11-20-1', date: '2026-11-20', text: 'First tomato flowers.', kind: 'note', areaId: 'bed-1' };
  const at = (id: string) => `users/ann/gardens/garden-1/journal/${id}`;
  it('the owner keeps notes', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), at(entry.id)), entry));
    await assertSucceeds(getDoc(doc(as('ann'), at(entry.id))));
    await assertSucceeds(deleteDoc(doc(as('ann'), at(entry.id))));
  });
  it('nobody else can read them', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), at(entry.id)), entry));
    await assertFails(getDoc(doc(as('bob'), at(entry.id))));
  });
  it('refuses empty or long text, other kinds and unknown keys', async () => {
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, text: '' }));
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, text: 'x'.repeat(2001) }));
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, kind: 'harvest' }));
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, photo: 'a.jpg' }));
    await assertFails(setDoc(doc(as('ann'), at('note-1')), { ...entry, id: 'note-1' }));
  });
});

describe('users/{uid}/gardens/{gardenId}/harvests', () => {
  const entry = { id: 'h-2027-01-20-1', date: '2027-01-20', plantingId: 'tomato-1', plantId: 'tomato', grams: 450 };
  const at = (id: string) => `users/ann/gardens/garden-1/harvests/${id}`;
  it('the owner logs and removes harvests', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), at(entry.id)), { ...entry, note: 'First ones' }));
    await assertSucceeds(getDoc(doc(as('ann'), at(entry.id))));
    await assertSucceeds(deleteDoc(doc(as('ann'), at(entry.id))));
  });
  it('nobody else can read or write them', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), at(entry.id)), entry));
    await assertFails(getDoc(doc(as('bob'), at(entry.id))));
    await assertFails(setDoc(doc(as('bob'), `users/ann/gardens/garden-1/harvests/h-2027-01-20-2`), { ...entry, id: 'h-2027-01-20-2' }));
  });
  it('refuses bad weights, ids and unknown keys', async () => {
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, grams: 0 }));
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, grams: 100001 }));
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, grams: 4.5 }));
    await assertFails(setDoc(doc(as('ann'), at(entry.id)), { ...entry, price: 3 }));
    await assertFails(setDoc(doc(as('ann'), at('harvest-1')), { ...entry, id: 'harvest-1' }));
  });
});

describe('plan stagger setting', () => {
  it('is a yes or no', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, stagger: false }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, stagger: 'often' }));
  });
  it('remembers season-end feedback (M6), as a map of foods', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, feedback: { tomato: { 'tomato-1': 'too much' } } }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, feedback: ['too much'] }));
  });
  it('remembers the lessons read (M4), as a short list', async () => {
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, learned: ['start-small', 'watering'] }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, learned: 'watering' }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, learned: Array.from({ length: 101 }, (_, i) => `l${i}`) }));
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
  it('takes up to 30 answers (22 since "grow it anyway / not this" joined them), no more', async () => {
    const keys = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, true]));
    await assertSucceeds(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, answers: keys(30) }));
    await assertFails(setDoc(doc(as('ann'), 'users/ann/plans/main'), { ...plan, answers: keys(31) }));
  });
});

describe('the 2024 app\'s data', () => {
  // Not ours: our rules file grants nothing there (the console keeps the 2024 app's own rules).
  it.each(['users/ann', 'userGardens/g1', 'userPlants/p1', 'plants/tomato'])('%s is untouched by our rules', async p => {
    await assertFails(getDoc(doc(as('ann'), p)));
    await assertFails(setDoc(doc(as('ann'), p), { x: 1 }));
  });
});

describe('deleting an account (ADR 0007)', () => {
  it('lets the owner delete everything this app keeps, and never the 2024 app\'s users/{uid} document', async () => {
    await env.withSecurityRulesDisabled(async c => {
      const db = c.firestore();
      await setDoc(doc(db, 'users/ann'), { name: 'Ann (2024 app profile)' });
      await setDoc(doc(db, 'users/ann/plans/main'), plan);
      await setDoc(doc(db, 'users/ann/gardens/garden-1'), { id: 'garden-1', name: 'Home', postcode: '3175', northDeg: 0, areas: {} });
      await setDoc(doc(db, 'users/ann/gardens/garden-1/harvests/h-2027-01-20-1'), { id: 'h-2027-01-20-1', date: '2027-01-20', plantingId: 'tomato-1', plantId: 'tomato', grams: 450 });
    });
    await assertSucceeds(deleteDoc(doc(as('ann'), 'users/ann/gardens/garden-1/harvests/h-2027-01-20-1')));
    await assertSucceeds(deleteDoc(doc(as('ann'), 'users/ann/gardens/garden-1')));
    await assertSucceeds(deleteDoc(doc(as('ann'), 'users/ann/plans/main')));
    await assertFails(deleteDoc(doc(as('ann'), 'users/ann')));
    await assertFails(deleteDoc(doc(as('bob'), 'users/ann/plans/main')));
  });
});

describe('Storage: plantkeeper-au/users/{uid}/gardens/{gardenId}/plan-*', () => {
  const file = 'plantkeeper-au/users/ann/gardens/garden-1/plan-1734000000000.jpg';
  const files = (uid: string | null) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).storage();
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  it('the owner uploads, reads and deletes their garden’s plan image', async () => {
    await assertSucceeds(uploadBytes(ref(files('ann'), file), jpeg, { contentType: 'image/jpeg' }));
    await assertSucceeds(getBytes(ref(files('ann'), file)));
    await assertSucceeds(deleteObject(ref(files('ann'), file)));
  });
  it('nobody else, and nobody signed out, can see or change it', async () => {
    await assertSucceeds(uploadBytes(ref(files('ann'), file), jpeg, { contentType: 'image/jpeg' }));
    await assertFails(getBytes(ref(files('bob'), file)));
    await assertFails(getBytes(ref(files(null), file)));
    await assertFails(uploadBytes(ref(files('bob'), file), jpeg, { contentType: 'image/jpeg' }));
    await assertFails(deleteObject(ref(files('bob'), file)));
  });
  it('takes only pictures, named plan-<time>, of at most 3 MB', async () => {
    await assertFails(uploadBytes(ref(files('ann'), file), jpeg, { contentType: 'application/pdf' }));
    await assertFails(uploadBytes(ref(files('ann'), 'plantkeeper-au/users/ann/gardens/garden-1/notes.txt'), jpeg, { contentType: 'image/jpeg' }));
    await assertFails(uploadBytes(ref(files('ann'), file), new Uint8Array(3 * 1024 * 1024 + 1), { contentType: 'image/jpeg' }));
    await assertFails(uploadBytes(ref(files('ann'), 'other-app/users/ann/photo.jpg'), jpeg, { contentType: 'image/jpeg' }));
  });
});
