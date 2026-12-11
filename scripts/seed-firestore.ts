/*
 * Writes the plant table (src/domain/plants.ts) to Firestore: plantCatalogue/{id}.
 * (Not plants/{id}: that collection belongs to the 2024 PlantKeeper app and is left alone.)
 * Uses a service account, so it bypasses the security rules. Run by the "Seed plants" GitHub workflow with the
 * FIREBASE_SERVICE_ACCOUNT secret, or locally:
 *   FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" npm run seed
 */
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { PLANTS } from '../src/domain/plants';

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) { console.error('Set FIREBASE_SERVICE_ACCOUNT to the service-account JSON.'); process.exit(1); }
const account = JSON.parse(raw);
initializeApp({ credential: cert(account), projectId: account.project_id });
const db = getFirestore();

(async () => {
  const batch = db.batch();
  for (const p of PLANTS) batch.set(db.collection('plantCatalogue').doc(p.id), JSON.parse(JSON.stringify(p)));
  await batch.commit();
  console.log(`Wrote ${PLANTS.length} plants to ${account.project_id}`);
})().catch(e => { console.error(e); process.exit(1); });
