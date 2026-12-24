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
  Express biasa yang di-deploy di Render.
- **Cloudinary** — penyimpanan foto. Dipilih karena gratis sampai 25 GB
  tanpa perlu mendaftarkan kartu kredit (beda dengan Cloudflare R2 yang
  mewajibkan kartu walau masih di batas gratis).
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

## Menyiapkan Cloudinary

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

## Deploy ke Render

1. Render → **New → Web Service** → hubungkan repo GitHub ini.
2. **Root Directory**: `server`.
3. **Build Command**: `npm ci`. **Start Command**: `npm start`.
4. Isi semua Environment Variables yang ada di `.env.example`
   (termasuk `CORS_ORIGIN` diisi URL demo frontend, bukan localhost).
5. Setelah deploy, update `vercel.json` / konfigurasi frontend supaya
   memanggil URL Render ini, bukan `/api` relatif (lihat bagian "Mode
   uji Vercel" di README utama repo).

## Daftar endpoint

Sama seperti tabel di README utama, kini dengan autentikasi sungguhan
(cookie `axcn_token`, bukan header `x-demo-role`):

| Endpoint | Fungsi | Akses |
| --- | --- | --- |
| POST /api/register | Daftar akun untuk anggota yang sudah ada di tabel members | publik |
| POST /api/login | Masuk dengan login/email + sandi | publik |
| POST /api/logout | Keluar | — |
| GET /api/profile | Profil akun aktif | perlu login |
| POST /api/promote | Admin menaikkan peran anggota ke korwil/admin | admin |
| GET /api/members | Direktori publik | publik |
| POST /api/members | Tambah anggota | admin, korwil (wilayah sendiri) |
| GET /api/posts | Daftar kabar + status suka/komentar | publik (status suka beda jika login) |
| POST /api/posts | Terbitkan kabar | admin, korwil |
| POST /api/likes | Suka/batal suka | perlu login |
| POST /api/comments | Kirim komentar | perlu login |
| GET /api/events | Agenda + status pendaftaran | publik (status beda jika login) |
| POST /api/registrations | Daftar Kopdar/Kopsan/Touring | perlu login |
| POST /api/upload | Unggah foto (field `image`, JPEG/PNG/WebP, maks 5 MB) | perlu login |

## Akun demo setelah seed

Sandi semua akun demo: `Axcn12345` (ganti sebelum dipakai sungguhan).

| Login | Peran | Wilayah |
| --- | --- | --- |
| AX-001 | Anggota | Kota Tangerang |
| AX-002 | Superadmin | Tangkab |
| AX-005 | Korwil | Kota Tangerang |
| AX-007, AX-008 | Korwil (dua koordinator) | Serci |
