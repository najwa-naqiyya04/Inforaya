// Memberi peran admin/moderator lewat custom claim.
// Pakai: npx tsx scripts/set-role.ts email@contoh.com admin
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';

const [email, role] = process.argv.slice(2);
if (!email || !['admin', 'moderator', 'citizen'].includes(role)) {
  console.error('Pemakaian: npx tsx scripts/set-role.ts <email> <admin|moderator|citizen>');
  process.exit(1);
}

initializeApp({
  credential: cert(JSON.parse(readFileSync('./serviceAccount.json', 'utf8'))),
});

const user = await getAuth().getUserByEmail(email);
await getAuth().setCustomUserClaims(user.uid, { role });
await getFirestore().doc(`users/${user.uid}`).update({ role });
console.log(`Selesai: ${email} -> ${role}. Minta pengguna keluar lalu masuk lagi.`);
