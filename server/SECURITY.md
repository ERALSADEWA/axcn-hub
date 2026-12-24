# Laporan keamanan & beban — AXCN Hub API

Audit dilakukan 24 Desember 2026 terhadap `server/` (backend produksi),
memakai kerangka **OWASP API Security Top 10 (2023)** dan **OWASP Top 10
Web (2021)**, ditambah pengecekan dependensi (`npm audit`) dan pengujian
beban terbatas. Semua temuan yang bisa diperbaiki langsung di kode sudah
diperbaiki pada commit yang menyertai laporan ini.

## Ringkasan

| Area | Status sebelum | Status sesudah |
| --- | --- | --- |
| SQL Injection (D1) | Aman (semua query pakai parameter `?`) | Tetap aman, diverifikasi ulang |
| Broken Object Level Authorization | Aman (ID akun selalu dari token, bukan input klien) | Tetap aman |
| Rate limiting | Hanya di `/api/login` | Ditambah pembatas umum 120 req/menit/IP di semua `/api/*` |
| Info disclosure (`X-Powered-By`) | Bocor `Express` | Dimatikan |
| Security headers (CSP, HSTS, nosniff, dll) | Tidak ada | Dipasang lewat `helmet` |
| Cache data sensitif | Berpotensi ke-cache (`public, max-age=0`) | Dipaksa `Cache-Control: no-store` di semua respons API |
| Masa berlaku token login | 30 hari, tidak bisa dicabut | Diturunkan ke 7 hari |
| CORS | Satu origin saja | Mendukung banyak origin lewat allowlist eksplisit |
| Dependensi (CVE) | 0 celah (`npm audit`) | 0 celah, dependensi baru (`helmet`) juga 0 celah |

## 1. OWASP API Security Top 10 (2023)

**API1 — Broken Object Level Authorization**: Tidak ditemukan. Semua
aksi yang menyentuh data milik akun (like, komentar, pendaftaran, upload)
memakai `req.account.accountId` dari token JWT yang sudah diverifikasi,
bukan ID yang dikirim klien — klien tidak bisa menyamar jadi akun lain.

**API2 — Broken Authentication**: Sandi di-hash bcrypt (cost 10), JWT
ditandatangani kunci 256-bit acak. **Perbaikan**: percobaan login kini
dibatasi (brute-force), dan masa berlaku token dipersingkat dari 30 ke 7
hari. **Keterbatasan yang masih ada**: token tidak bisa dicabut sebelum
kedaluwarsa (tidak ada daftar token yang diblokir/blocklist di database)
— kalau token dicuri, tetap valid sampai 7 hari. Solusi penuh (refresh
token + blocklist) di luar cakupan tugas ini, tapi dicatat sebagai risiko
yang diketahui.

**API3 — Broken Object Property Level Authorization**: Tidak ditemukan.
Semua endpoint memakai whitelist field eksplisit (`destructuring` nama
field tertentu), tidak ada "mass assignment" dari body mentah. Respons
publik (`/api/members`, dll) hanya mengembalikan field yang memang
dimaksudkan publik — `password_hash` tidak pernah ikut terkirim.

**API4 — Unrestricted Resource Consumption**: Ini temuan paling
signifikan. Sebelum perbaikan, cuma `/api/login` yang dibatasi; endpoint
lain (termasuk yang memanggil D1/Cloudinary, yang gratisannya ada
kuota harian) bisa dipanggil tanpa batas oleh satu klien. **Perbaikan**:
ditambah pembatas umum (120 permintaan/menit per IP) di semua rute
`/api`, berlaku sebelum permintaan menyentuh database atau Cloudinary.
Batas unggah foto juga sudah dibatasi 4 MB per berkas.

**API5 — Broken Function Level Authorization**: Tidak ditemukan. Semua
aksi admin/korwil (`/api/register`, `/api/promote`, `POST /api/members`,
`POST /api/posts`) diperiksa `requireRole()` sebelum jalan.

**API6 — Unrestricted Access to Sensitive Business Flows**: Pendaftaran
akun kini dibatasi admin saja (permintaan Eral), menutup celah bot bikin
akun massal otomatis.

**API7 — Server-Side Request Forgery**: Tidak ada endpoint yang membuat
server mengambil URL dari input pengguna, jadi tidak ada permukaan SSRF.

**API8 — Security Misconfiguration**: Ditemukan header `X-Powered-By:
Express` bocor ke publik (membantu penyerang tahu kerangka kerja yang
dipakai dan mencari CVE yang cocok) dan tidak ada header keamanan
standar. **Perbaikan**: `X-Powered-By` dimatikan, dan `helmet` dipasang
untuk CSP, HSTS, `X-Content-Type-Options: nosniff`, dll.

**API9 — Improper Inventory Management**: Tidak ada endpoint versi lama
yang masih aktif; satu backend, satu dokumentasi (`server/README.md`).

**API10 — Unsafe Consumption of APIs**: Respons dari D1 dan Cloudinary
selalu divalidasi (`json.success`, `result.secure_url`) sebelum dipakai;
frontend bahkan memvalidasi ulang origin URL foto (`res.cloudinary.com`)
sebelum menampilkannya — lapisan pertahanan ganda yang baik.

## 2. OWASP Top 10 Web yang relevan

- **A03 Injection**: diverifikasi manual — setiap pemanggilan D1 di
  `src/routes/*.js` memakai parameter `?`, tidak ada penggabungan string
  input pengguna ke query SQL di mana pun.
- **A02 Cryptographic Failures**: HTTPS dipaksa (HSTS dari Vercel),
  bcrypt untuk sandi, JWT HS256 dengan kunci 256-bit.
- **A07 Identification & Authentication Failures**: pesan galat login
  sengaja digeneralisir ("Nama/ID/email atau sandi salah") supaya
  penyerang tidak bisa menebak akun mana yang terdaftar (user
  enumeration).

## 3. Dependensi (CVE)

`npm audit` di `server/`: **0 kerentanan** pada seluruh dependensi
(termasuk setelah menambah `express-rate-limit` dan `helmet`). Semua versi
dependensi dikunci lewat `package-lock.json` yang ter-commit, sesuai
anjuran M11 (hindari auto-update versi yang bisa membawa versi
berbahaya/typosquatting tanpa disadari).

## 4. Soal beban tinggi (1000+ pengguna bersamaan) dan DDoS

**Tidak dilakukan flood/stress test sungguhan terhadap domain production**
(`axcn-hub-api.vercel.app`, `axcn-banten-web.vercel.app`). Alasannya:
keduanya jalan di infrastruktur bersama (shared) milik Vercel/Cloudflare
dengan kuota gratis; mengirim traffic tinggi ke sana melanggar Terms of
Service penyedia, berisiko akun ditandai sebagai penyalahgunaan, dan bisa
menghabiskan kuota gratis (D1: 100.000 baris tulis/hari) yang dipakai
bersama untuk keperluan kuliah ini. Sebagai gantinya, dilakukan:

1. **Uji beban lokal (aman)**: 300 permintaan bersamaan ke
   `GET /api/members` di server lokal (bukan production). Hasil: server
   tidak pernah crash; ~120 permintaan pertama berhasil (200), sisanya
   otomatis ditolak rapi oleh rate limiter (429) alih-alih membebani
   database. Ini membuktikan mekanisme pembatas berfungsi seperti
   dirancang.
2. **Analisis arsitektur** untuk pertanyaan "1000 orang online
   bersamaan":
   - Backend ini **serverless** (Vercel Functions) — bukan satu server
     yang bisa kehabisan RAM/CPU seperti VPS biasa. Vercel otomatis
     menjalankan banyak instance paralel untuk menangani banyak
     permintaan bersamaan (auto-scaling), jadi secara infrastruktur,
     backend ini tidak akan "down" karena kebanjiran koneksi seperti
     server tradisional.
   - **Batas sesungguhnya** bukan di jumlah pengguna, tapi di **kuota**:
     Cloudflare D1 (100.000 baris ditulis/hari di tier gratis),
     Cloudinary (kuota unggah/bandwidth bulanan), dan jatah eksekusi
     fungsi Vercel di paket gratis. Dengan 1000 pengguna aktif wajar
     (bukan serangan), kuota ini masih cukup untuk kebutuhan tugas
     kuliah/demo; untuk pemakaian produksi sungguhan, perlu upgrade ke
     paket berbayar masing-masing penyedia.
   - Rate limiter yang baru ditambahkan (120 req/menit/IP di semua
     rute) adalah pertahanan utama terhadap **satu pihak** yang
     sengaja membanjiri (baik niat jahat maupun bug di frontend yang
     memanggil API berulang-ulang tanpa henti). Ini tidak menghentikan
     serangan DDoS terdistribusi sungguhan (banyak IP berbeda
     sekaligus) — itu levelnya infrastruktur jaringan (Vercel dan
     Cloudflare punya proteksi DDoS bawaan di edge network mereka,
     di luar kendali kode aplikasi ini).
   - Kesimpulan realistis: untuk skala tugas kuliah dan demo UAS,
     backend ini **aman dari lonjakan traffic wajar** berkat
     serverless + rate limiting. Untuk serangan DDoS terdistribusi
     sungguhan, mitigasinya ada di lapisan Vercel/Cloudflare sendiri
     (bagian dari layanan mereka), bukan sesuatu yang perlu/bisa
     dibangun ulang di level kode aplikasi untuk tugas ini.

## 5. Yang sengaja tidak diubah (di luar cakupan)

- **Refresh token / pencabutan sesi** — butuh tabel blocklist token dan
  alur refresh terpisah; akan jadi over-engineering untuk cakupan Tugas 3.
- **Web Application Firewall (WAF)** — di luar kendali kode aplikasi,
  bisa diaktifkan lewat dashboard Cloudflare/Vercel kalau diperlukan.
- **Audit logging terstruktur** — Vercel sudah menyediakan log fungsi
  dasar lewat dashboard-nya; logging khusus (mis. ke layanan pihak
  ketiga) dianggap berlebihan untuk cakupan tugas ini.

## 6. Sprint 4 — tindak lanjut audit Eral (Gemini) · 24 Desember 2026

Eral mengaudit proyek ini terpisah (pakai Gemini) dan meminta 9 perbaikan
lanjutan. Semua sudah dikerjakan:

1. **Kredensial dummy production** — sandi kelima akun demo di-rotasi ke
   nilai acak langsung di D1 produksi (bukan lewat berkas seed yang
   ter-commit), dan sandi contoh dihapus dari `README.md` (sebelumnya
   tertulis plaintext di berkas publik — siapa pun yang buka repo bisa
   masuk sebagai Superadmin). Sandi baru dibagikan lewat kanal pribadi.
2. **CSRF** — `src/csrf.js` mewajibkan header `X-AXCN-Request: portal`
   di semua permintaan selain GET. Header kustom dipilih karena form
   HTML lintas situs (vektor CSRF klasik) tidak bisa menambahkan header
   kustom, sementara cookie sesi kita `sameSite:'none'` (wajib untuk
   lintas domain) tidak memberi proteksi CSRF bawaan browser.
3. **Pencabutan sesi + peran terbaru** — JWT sekarang cuma berisi
   `accountId` + `token_version`; peran/wilayah/dll selalu diambil ulang
   dari D1 di setiap permintaan (`src/auth.js`). Mengubah sandi menaikkan
   `token_version` dan langsung mencabut semua sesi lama akun itu.
4. **Rate limiter terdistribusi** — aktif di produksi memakai Upstash
   Redis (REST API). Diverifikasi langsung: kunci pembatas untuk alamat
   IP asli (bukan `::1` lokal) benar-benar tersimpan di Redis setelah
   permintaan ke `axcn-hub-api.vercel.app`, membuktikan batasnya global
   lintas semua instance serverless, bukan cuma per instance yang
   sedang hangat. Lihat README bagian "Rate limiter dan Upstash Redis".
5. **Validasi isi file + batas per akun** — unggahan foto diperiksa byte
   pembukanya (magic number), bukan cuma mimetype yang diklaim klien;
   maksimal 20 unggahan/akun/hari.
6. **Normalisasi + validasi sandi** — login/email dinormalisasi
   (trim+lowercase) sebelum disimpan/dicek keunikan. Sandi divalidasi
   8–72 byte UTF-8 (sebelumnya cuma batas bawah) karena bcrypt diam-diam
   memotong sandi di atas 72 byte.
7. **Endpoint baru** — `POST /api/change-password` dan
   `GET /api/unlinked-members` (admin-only, dipakai form bikin akun).
8. **GET /api/members wajib login** — sebelumnya publik; sekarang
   mencocokkan keputusan privasi direktori yang sudah diterapkan di
   frontend.
9. **JWT_SECRET & timeout D1** — server gagal start kalau `JWT_SECRET`
   belum diset/kurang dari 32 karakter; panggilan ke D1 punya timeout 8
   detik sendiri (sebelumnya mengandalkan timeout platform Vercel).

Semua perubahan diverifikasi di production (`axcn-hub-api.vercel.app`)
sebelum dilaporkan selesai: proteksi CSRF, sesi lama tercabut setelah
ganti sandi, direktori anggota menolak akses tanpa login, dan sandi lama
(sebelum rotasi) ditolak.
