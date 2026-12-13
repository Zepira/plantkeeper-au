/*
 * Writes the plant catalogue (src/data/catalogue.json, built by `npm run plants:build` from data/plants/*.json) to
 * Firestore: plantCatalogue/{id}, and nothing else. Ornamentals go too (the catalogue is shared with the garden bed
 * planner, ADR 0008); PlantKeeper's loadCatalogue keeps only the records PlantRecord accepts.
 * (Not plants/{id}: that collection belongs to the 2024 PlantKeeper app and is left alone.)
 * Uses a service account, so it bypasses the security rules. Run by the "Seed plants" GitHub workflow with the
 * FIREBASE_SERVICE_ACCOUNT secret (Alana runs it), or locally:
 *   FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" npm run seed
 */
import fs from 'node:fs';
import path from 'node:path';

import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import { schemaFor } from '../src/domain/schema';

const COLLECTION = 'plantCatalogue';
const file = path.join(__dirname, '..', 'src', 'data', 'catalogue.json');
if (!fs.existsSync(file)) { console.error('No src/data/catalogue.json: run npm run plants:build first.'); process.exit(1); }
const records = (JSON.parse(fs.readFileSync(file, 'utf8')) as unknown[]).map(r => schemaFor(r).parse(r));

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) { console.error('Set FIREBASE_SERVICE_ACCOUNT to the service-account JSON.'); process.exit(1); }
const account = JSON.parse(raw);
initializeApp({ credential: cert(account), projectId: account.project_id });
const db = getFirestore();

(async () => {
  const batch = db.batch();
  for (const r of records) batch.set(db.collection(COLLECTION).doc(r.id), JSON.parse(JSON.stringify(r)));
  await batch.commit();
  console.log(`Wrote ${records.length} plants to ${COLLECTION} in ${account.project_id}`);
})().catch(e => { console.error(e); process.exit(1); });
