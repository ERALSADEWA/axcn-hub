# AXCN Hub API (backend produksi)

Backend Express untuk AXCN Banten Hub. Menggantikan simulasi `local-api.js`
di folder akar (yang dibuat Eral untuk pengujian lokal) dengan API
produksi sungguhan: autentikasi, otorisasi per peran, dan unggah gambar.

Dikerjakan oleh **Naufal Fatu Rahmadhan**, sesuai pembagian tugas di
README utama repo ini.

## Teknologi

- **Express 5** — server API.
- **Cloudflare D1** — database (SQLite terkelola), diakses lewat REST API
  Cloudflare (bukan binding Workers), supaya tetap bisa dipanggil dari
  Express biasa yang di-deploy sebagai serverless function di Vercel.
- **Google Drive dan YouTube** untuk unggahan pengurus. Ikuti [konfigurasi OAuth dan migrasi 008](MEDIA-GOOGLE.md).
- **Cloudinary** untuk kompatibilitas dengan arsip lama.
- **bcryptjs** — hash sandi. **jsonwebtoken** — sesi login lewat cookie
  httpOnly.

## Menyiapkan Cloudflare D1

1. Buka dashboard Cloudflare → **Workers & Pages → D1** → buat database,
   misalnya `axcn-hub`. Catat **Database ID**.
2. Buat API Token di **My Profile → API Tokens** dengan izin `D1: Edit`
   untuk akun Cloudflare-mu. Catat **Account ID** (terlihat di sidebar
   dashboard) dan token-nya.
3. Jalankan migrasi dengan `wrangler` (sekali saja, dari komputer mana
   pun yang sudah `npm install -g wrangler` dan login):
   ```bash
   wrangler d1 execute axcn-hub --remote --file=migrations/001_init.sql
   wrangler d1 execute axcn-hub --remote --file=migrations/002_seed.sql
   wrangler d1 execute axcn-hub --remote --file=migrations/003_seed_accounts.sql
   ```
4. Isi `CF_ACCOUNT_ID`, `CF_API_TOKEN`, `CF_D1_DATABASE_ID` di `.env`.

## Staf web dan kendaraan

Ikuti [panduan profil staf](PROFIL-STAF.md) untuk migrasi 009. Direktori hanya membaca anggota. Pengelola web memiliki profil terpisah tanpa wilayah dan kendaraan. Pilihan Ertiga membutuhkan skema baru dan aktivasi backend. Data formulir nyata tidak dikemas bersama aplikasi.

## Cloudinary lama (opsional)

Rute ini nonaktif secara default. Aktifkan hanya bila masih dibutuhkan melalui `AXCN_LEGACY_CLOUDINARY=1`.

1. Daftar gratis di cloudinary.com (tanpa kartu kredit).
2. Di **Dashboard**, catat **Cloud Name**, **API Key**, dan **API Secret**
   yang tampil begitu masuk.
3. Isi `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
   `CLOUDINARY_API_SECRET` di `.env`.

## Menjalankan lokal

```bash
cd server
npm ci
cp .env.example .env   # lalu isi nilainya
npm run dev
```

Server jalan di `http://localhost:3000`. Jalankan pengujian dengan
`npm test` — pengujian ini hanya menguji logika murni (validasi, hash
sandi, token) dan tidak menghubungi D1/Cloudinary, jadi tidak butuh
kredensial.

## Deploy ke Vercel

Backend ini dibuat jadi satu Vercel Project terpisah dari frontend
(frontend tetap pakai `vercel.json` di root repo). `server/vercel.json`
dan `server/api/index.js` membungkus Express app jadi serverless
function, supaya Vercel (gratis, tanpa kartu kredit) bisa menjalankannya.

Repo ini dipakai bersama dan servernya terhubung ke akun Eral sebagai
pemilik, jadi integrasi Git Vercel kadang tidak melihat repo ini dari
akun kolaborator. Cara paling pasti: deploy lewat CLI dari folder
`server/`.

```bash
cd server
npx vercel login      # buka tautan verifikasi di browser sendiri
npx vercel link       # pilih "create new project", scope akun sendiri
npx vercel env add JWT_SECRET
npx vercel env add CF_ACCOUNT_ID
npx vercel env add CF_API_TOKEN
npx vercel env add CF_D1_DATABASE_ID
npx vercel env add CLOUDINARY_CLOUD_NAME
npx vercel env add CLOUDINARY_API_KEY
npx vercel env add CLOUDINARY_API_SECRET
npx vercel env add CORS_ORIGIN   # isi URL frontend produksi
npx vercel --prod
```

Setiap `vercel env add` akan menanyakan nilainya (isi dari `.env`
lokal) dan lingkungan mana yang dipakai (pilih Production, Preview,
Development sekaligus). Setelah `vercel --prod` selesai, Vercel
menampilkan URL publik (`https://axcn-hub-api.vercel.app` atau
serupa) — itu yang dipakai frontend untuk memanggil API.

## Penting untuk integrasi frontend (buat Eral)

Frontend-nya sendiri sudah memakai pendekatan **Vercel rewrite**: domain
frontend mem-proxy `/api/*` ke backend ini lewat server-side (lihat
`vercel.json` di root repo), jadi browser menganggapnya same-origin dan
`credentials: 'same-origin'` di `src/online.js` sudah tepat — tidak perlu
`credentials: 'include'` atau URL absolut.

Dua hal yang **wajib** diperhatikan di luar itu:

1. Setiap permintaan yang mengubah data (semua method selain GET) harus
   menyertakan header `X-AXCN-Request: portal` — ini sudah dikirim
   `src/online.js`, cuma dicatat di sini karena backend sekarang menolak
   (403) permintaan tanpa header ini sebagai proteksi CSRF.
2. `CORS_ORIGIN` di env var backend memuat daftar origin yang diizinkan
   (dipisah koma). Kalau ada domain frontend baru, env var ini perlu
   diupdate juga, kalau tidak permintaan dari domain itu akan ditolak.

## Kebijakan akun (disengaja, bukan keterbatasan)

- **Tidak ada pendaftaran mandiri.** Satu-satunya jalan punya akun adalah
  dibuatkan Superadmin lewat `POST /api/register`. Anggota yang belum
  dibuatkan akun tidak bisa login sama sekali — percobaan login untuk
  nama/ID/email yang tidak punya akun ditolak dengan pesan yang sama
  seperti sandi salah (supaya tidak bocor anggota mana yang sudah/belum
  punya akun).
- **Google Sign-In (rencana ke depan) hanya untuk menghubungkan akun yang
  sudah ada**, bukan membuat akun otomatis. Alurnya nanti: anggota login
  dulu dengan akun yang sudah dibuatkan Superadmin, baru menautkan akun
  Google-nya dari halaman profil. Login via Google tanpa akun yang sudah
  ada harus ditolak, sama seperti login biasa.

## Daftar endpoint

Sama seperti tabel di README utama, kini dengan autentikasi sungguhan
(cookie `axcn_token`, bukan header `x-demo-role`):

| Endpoint | Fungsi | Akses |
| --- | --- | --- |
| POST /api/register | Buat akun untuk anggota yang sudah ada di tabel members | admin |
| POST /api/login | Masuk dengan nama lengkap, ID (login), atau email + sandi. Maks 5 percobaan/15 menit per IP | publik |
| POST /api/logout | Keluar | — |
| GET /api/profile | Profil akun aktif | perlu login |
| POST /api/promote | Admin menaikkan peran anggota ke korwil/admin | admin |
| POST /api/change-password | Ganti sandi akun sendiri; mencabut sesi lain | perlu login |
| GET /api/members | Direktori (nama, wilayah, mobil) | perlu login |
| GET /api/unlinked-members | Anggota yang belum punya akun, buat form bikin akun | admin |
| POST /api/members | Tambah anggota | admin, korwil (wilayah sendiri) |
| GET /api/posts | Daftar kabar + status suka/komentar | publik (status suka beda jika login) |
| POST /api/posts | Terbitkan kabar | admin, korwil |
| POST /api/likes | Suka/batal suka | perlu login |
| POST /api/comments | Kirim komentar | perlu login |
| GET /api/events | Agenda + status pendaftaran | publik (status beda jika login) |
| POST /api/registrations | Daftar Kopdar/Kopsan/Touring | perlu login |
| POST /api/upload | Foto Cloudinary lama jika diaktifkan | Superadmin dan Korwil |
| GET /api/google-media | Tujuan dan riwayat unggahan sendiri | Superadmin dan Korwil |
| POST /api/google-media | Mulai unggah atau hubungkan Google | Superadmin dan Korwil. Hanya pemilik untuk koneksi |
| GET /api/google-return | Callback OAuth sekali pakai | Superadmin pemilik |
| POST /api/google-chunk | Potongan berkas 2 MiB | Pengurus pemilik sesi unggahan |

## Rate limiter dan Upstash Redis

Pembatas laju (login & umum) memakai [Upstash](https://upstash.com)
Redis (REST API, tingkat gratis) lewat dua env var ini, sudah diisi di
produksi:

```
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```

`src/rateLimiter.js` otomatis memakainya begitu keduanya ada — jadi
batasnya benar-benar global lintas semua instance serverless Vercel,
bukan cuma per instance yang sedang hangat. Kalau dua env var ini
kosong (mis. di lokal tanpa mau setup Upstash sendiri), otomatis
fallback ke memori proses tanpa perlu ubah kode.

## Akun demo setelah seed

| Login | Peran | Wilayah |
| --- | --- | --- |
| AX-001 | Anggota | Kota Tangerang |
| AX-002 | Superadmin | Tangkab |
| AX-005 | Korwil | Kota Tangerang |
| AX-007, AX-008 | Korwil (dua koordinator) | Serci |

Sandinya **sengaja tidak ditulis di sini** — file ini publik di GitHub, jadi
sandi yang ditulis di sini bukan lagi rahasia buat siapa pun yang buka repo.
Sandi tiap akun demo sudah dirotasi ke nilai acak lewat `UPDATE` langsung ke
D1 (bukan lewat berkas seed yang ter-commit); minta sandinya lewat kanal
pribadi (chat), jangan pernah ditulis ulang ke berkas yang di-commit.
