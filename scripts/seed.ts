// Mengisi Firestore dengan data awal dari src/data/mockData.ts
// Jalankan sekali: npx tsx scripts/seed.ts
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import {
  INITIAL_DEMONSTRATIONS,
  INITIAL_FACILITIES,
  INITIAL_SITUATION_BRIEFS,
} from '../src/data/mockData';

initializeApp({
  credential: cert(JSON.parse(readFileSync('./serviceAccount.json', 'utf8'))),
});
const db = getFirestore();
db.settings({ ignoreUndefinedProperties: true });

async function seed(name: string, items: { id: string }[]) {
  const batch = db.batch();
  for (const { id, ...data } of items) batch.set(db.collection(name).doc(id), data);
  await batch.commit();
  console.log(`${name}: ${items.length} dokumen`);
}

await seed('demonstrations', INITIAL_DEMONSTRATIONS);
await seed('briefs', INITIAL_SITUATION_BRIEFS);
await seed('facilities', INITIAL_FACILITIES);
// Contoh laporan warga TIDAK ikut di-seed: laporan asli dibuat oleh pengguna terdaftar.
console.log('Selesai.');
