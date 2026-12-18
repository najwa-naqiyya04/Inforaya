# InfoRaya

Platform informasi publik (React 19 + Vite + Tailwind + Leaflet) dengan backend Firebase
(Authentication + Cloud Firestore). Semua postingan, komentar, dan perubahan admin tersimpan di
Firestore dan tampil real-time untuk semua pengguna.

## Menjalankan

```bash
npm install          # .npmrc sudah mengatur legacy-peer-deps
npm run dev          # http://localhost:3000
```

Konfigurasi Firebase dibaca dari `.env.local` (lihat `.env.example`). Restart `npm run dev`
setiap kali file itu diubah.

## Setup Firebase (sekali saja)

1. **Console → Authentication → Sign-in method:** aktifkan Email/Password dan Google.
2. **Console → Firestore Database → Create database** (lokasi `asia-southeast2`, mode production).
3. **Pasang rules dan indeks** (wajib, jika tidak database terbuka atau query gagal):
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore
   ```
   Project default sudah diatur di `.firebaserc` (`inforaya-f5767`).
4. **Isi data awal:** Console → Project settings → Service accounts → *Generate new private key*,
   simpan sebagai `serviceAccount.json` di folder ini (jangan dibagikan; sudah ada di `.gitignore`), lalu:
   ```bash
   npx tsx scripts/seed.ts
   ```
5. **Jadikan akun admin:** daftar dulu lewat halaman `/daftar`, lalu:
   ```bash
   npx tsx scripts/set-role.ts emailanda@gmail.com admin
   ```
   Keluar dan masuk lagi agar peran berlaku. Peran hanya bisa diubah lewat script ini.

## Deploy

```bash
npm run build
firebase deploy --only hosting
```

Tambahkan domain hasil deploy di Authentication → Settings → Authorized domains.

## Struktur data Firestore

| Koleksi | Baca | Tulis |
| --- | --- | --- |
| `demonstrations`, `briefs`, `facilities` | Publik | Admin |
| `reports` (komentar, konfirmasi, flag ada di dalam dokumen) | Publik, kecuali `rejected` (hanya staf) | Warga login: buat, komentar, konfirmasi, flag. Staf: moderasi |
| `usernames/{username}` | Publik | Saat daftar (menjamin username unik) |
| `users/{uid}` | Pemilik dan staf | Pemilik (kecuali `role`, `status`, `email`) |
| `users/{uid}/savedLocations`, `users/{uid}/notifications` | Pemilik | Pemilik |

`localStorage` hanya menyimpan preferensi lokasi di perangkat.
