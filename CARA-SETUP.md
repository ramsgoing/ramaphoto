# 🔧 Cara Setup Firebase — Ramdhani Photo

## Langkah 1: Buat Project Firebase
1. Buka https://console.firebase.google.com
2. Klik "Add project" → beri nama (misal: `ramdhani-photo`)
3. Disable Google Analytics (opsional) → Create project

---

## Langkah 2: Setup Cloudinary (untuk upload thumbnail - GRATIS)
1. Daftar di https://cloudinary.com (gratis, tanpa kartu kredit)
2. Setelah login, catat **Cloud Name** kamu di dashboard
3. Di Cloudinary → Settings → **Upload** → scroll ke **Upload presets**
4. Klik **Add upload preset**:
   - Preset name: `rams_gallery`
   - Signing Mode: **Unsigned**
   - Klik Save
5. Buka `admin/index.html`, cari baris:
   ```
   const CLOUDINARY_CLOUD_NAME = 'GANTI_CLOUD_NAME';
   ```
   Ganti `GANTI_CLOUD_NAME` dengan Cloud Name kamu.

---

## Langkah 3: Aktifkan Layanan Firebase

### A. Firestore Database
1. Sidebar → Build → **Firestore Database**
2. Klik "Create database" → pilih **"Start in test mode"** → pilih region → Done

### B. Firebase Storage
1. Sidebar → Build → **Storage**
2. Klik "Get started" → **"Start in test mode"** → Done

### C. Authentication (untuk login admin)
1. Sidebar → Build → **Authentication**
2. Klik "Get started"
3. Tab "Sign-in method" → aktifkan **Email/Password**
4. Tab "Users" → klik "Add user" → masukkan email & password admin kamu

---

## Langkah 3: Ambil Firebase Config
1. Project Overview → klik ikon `</>` (Web app)
2. Daftarkan app (nama bebas)
3. Copy bagian `firebaseConfig` yang muncul

---

## Langkah 4: Paste Config ke Kedua File HTML
Buka `index.html` DAN `admin.html`, cari bagian ini (ada di kedua file):

```js
const firebaseConfig = {
  apiKey: "GANTI_API_KEY",
  authDomain: "GANTI_PROJECT_ID.firebaseapp.com",
  ...
};
```

Ganti dengan config Firebase kamu. **Config-nya sama persis** untuk kedua file.

---

## Langkah 5: Upload & Selesai!
- Upload folder ini ke Netlify, Vercel, atau hosting manapun
- Buka `admin.html` → login pakai email & password yang kamu buat di Authentication
- Buka `index.html` → album yang kamu tambah dari admin langsung muncul realtime ✅

---

## Catatan Keamanan
Setelah semuanya jalan, ganti **Firestore Rules** di Firebase Console:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Public bisa baca albums & settings
    match /albums/{doc} { allow read: if true; allow write: if request.auth != null; }
    match /settings/{doc} { allow read: if true; allow write: if request.auth != null; }
    // Kode akses album privat (teks asli) — hanya admin
    match /albumSecrets/{id} { allow read, write: if request.auth != null; }
    // Permintaan edit: klien boleh MEMBUAT (dengan batasan isi), hanya admin yang boleh baca/ubah/hapus
    match /editRequests/{id} {
      allow create: if request.resource.data.keys().hasOnly(['code','albumId','albumName','folder','files','note','clientName','clientWa','clientEmail','status','createdAt','vid'])
        && request.resource.data.keys().hasAll(['code','albumId','albumName','folder','files','note','clientName','clientWa','clientEmail','status','createdAt','vid'])
        && request.resource.data.status == 'baru'
        && request.resource.data.createdAt == request.time
        && request.resource.data.code is string && request.resource.data.code.size() == 10
        && request.resource.data.files is list && request.resource.data.files.size() > 0 && request.resource.data.files.size() <= 300
        && request.resource.data.clientName is string && request.resource.data.clientName.size() > 0 && request.resource.data.clientName.size() <= 80
        && request.resource.data.clientWa is string && request.resource.data.clientWa.size() >= 9 && request.resource.data.clientWa.size() <= 20
        && request.resource.data.clientEmail is string && request.resource.data.clientEmail.size() <= 100
        && request.resource.data.note is string && request.resource.data.note.size() <= 800;
      allow read, update, delete: if request.auth != null;
    }
  }
}
```

Dan **Storage Rules**:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

---

## Galeri Foto + Pembayaran (Midtrans)
Fitur lihat/download foto dan pembayaran dijalankan oleh Cloudflare Worker di folder `worker/`.
Ikuti `worker/README.md`, lalu isi `GANTI_WORKER_URL` di `index.html`.
Folder Drive album harus di-share ke service account (bukan publik).


## Proxy Vercel (supaya foto bisa dimuat di jaringan yang memblokir workers.dev)

Web memanggil `/api/*` di domain Vercel, lalu `api/[...path].js` meneruskannya ke Worker.
Webhook Midtrans tetap langsung ke alamat Worker (workers.dev).

1. Buat rahasia acak (mis. `openssl rand -hex 24`).
2. Worker: `cd worker && wrangler secret put PROXY_SECRET` lalu `wrangler deploy`.
3. Vercel: Project Settings -> Environment Variables -> `PROXY_SECRET` (nilai sama) -> Redeploy.

Tanpa PROXY_SECRET semuanya tetap jalan, tapi semua pengunjung terhitung satu IP (batas kode & kuota gratis per IP jadi bersama).
