# Media AXCN di Google

## Alur

Di portal online, buka **Profil → Arsip komunitas**. Superadmin dan Korwil dapat mengunggah. Anggota dan pengunjung tidak memiliki jalur unggah. Mode uji tetap menggunakan data simulasi. Hanya Superadmin yang ID akun internalnya dikonfigurasi di backend dapat menyambungkan Google.

- **Foto ke Drive** mengompresi foto di perangkat, memeriksa format, dan menyimpan hasilnya ke folder privat **AXCN Banten - Arsip** yang dibuat aplikasi. Pertahankan folder ini tetap privat. Foto tidak otomatis ditampilkan di situs. Foto lama di Cloudinary tidak dipindah. Rute lama /api/upload dinonaktifkan kecuali AXCN_LEGACY_CLOUDINARY=1, dan tetap dibatasi ke pengurus.
- **Video ke YouTube** menerima MP4, MOV atau WebM sampai 128 MiB. Periksa judul, deskripsi, penonton dan visibilitas, lalu konfirmasi izin. Pilihan awal privat. Buka hasil di YouTube Studio untuk memeriksa pemrosesan dan visibilitas. Proyek API baru yang belum diaudit dapat dibatasi ke privat. Pemutar di portal memakai tautan YouTube. Unggah tidak otomatis menerbitkan kiriman komunitas.
- Unggahan berjalan per 2 MiB melalui API, maksimal 20 inisiasi per akun dalam 24 jam. Tetap di halaman selama unggah. Batas sesi 30 menit. Jika koneksi putus, periksa riwayat dan tujuan sebelum mencoba lagi. Belum ada pemulihan setelah tab ditutup. Setiap pengurus melihat maksimal 25 unggahan sendiri dalam 30 hari. Riwayat lama dan sesi kedaluwarsa dibersihkan saat unggahan baru dimulai. Penghapusan riwayat tidak menghapus media di Google.

## Penyiapan bersama

1. Gunakan akun pengurus yang sandinya unik dan sudah diganti dari sandi awal. Nonaktifkan akun demo pengurus dan cabut sesinya sebelum membuka akses ke media komunitas. Pastikan akun Google komunitas memiliki channel YouTube.
2. Di Google Cloud, aktifkan Drive API dan YouTube Data API v3. Siapkan OAuth consent screen dan klien bertipe Web application. Jika masih dalam tahap pengujian, masukkan akun Google pengelola ke daftar pengguna uji. Tambahkan redirect URI persis `https://axcn-banten-web.vercel.app/api/google-return`. Scope Drive adalah drive.file. Scope YouTube adalah youtube.upload dan youtube.readonly untuk memeriksa channel. Pastikan identitas aplikasi, kebijakan privasi, persetujuan dan proses verifikasi Google sesuai sebelum rilis umum.
3. Cadangkan D1, periksa tabel accounts, lalu terapkan `server/migrations/008_google_media.sql`. Migrasi media tidak memerlukan draf manajemen akun 005. Jangan ulangi seed. Pastikan backend bersumber dari commit rilis yang sama dengan frontend.
4. Atur variabel berikut **hanya pada backend** melalui pengaturan privat Vercel. Jangan gunakan awalan VITE_. Jangan masukkan nilai rahasia di Git, chat, atau log. Pastikan CORS_ORIGIN memuat origin portal.
5. Deploy API dan frontend. Buka Profil sebagai pemilik yang ditunjuk. Sambungkan Drive dan YouTube secara terpisah. Pilih akun dan channel yang sesuai. Melakukan login di browser saja belum memberikan izin API.
6. Uji satu foto dan satu video privat tanpa data pribadi. Periksa folder, channel, tombol, peran, dan riwayat. Periksa juga bahwa anggota tidak dapat mengunggah. Jangan membagikan tautan sebelum privasi dan persetujuan telah dicek.

| Variabel backend | Isi |
| --- | --- |
| AXCN_GOOGLE_ORIGIN | https://axcn-banten-web.vercel.app tanpa garis miring terakhir |
| AXCN_GOOGLE_CLIENT_ID | ID klien OAuth aplikasi web |
| AXCN_GOOGLE_CLIENT_SECRET | Rahasia klien OAuth |
| AXCN_GOOGLE_KEY | Kunci acak 32 byte dalam 64 digit heksadesimal. Buat secara privat dengan `openssl rand -hex 32`. Simpan cadangan di pengelola sandi. |
| AXCN_GOOGLE_OWNER_ID | accounts.id Superadmin pemilik dari D1, bukan ID anggota atau Gmail |
| AXCN_DRIVE_EMAIL | Gmail pemilik Drive |
| AXCN_YOUTUBE_CHANNEL_ID | ID channel UC… dari YouTube Studio, bukan nama @handle |

Untuk mencabut akses, cabut aplikasi di pengaturan koneksi akun Google, hapus grant dan sesi unggah terkait di D1 lalu nonaktifkan konfigurasi di backend. Mengganti kunci memerlukan penyambungan ulang. Token akses, token penyegaran dan URL sesi unggah terenkripsi di D1. Jangan mencatat URL callback lengkap atau isi header autentikasi. Pastikan retensi log penyedia sesuai.

## Referensi

- [Google OAuth web server](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Drive resumable upload](https://developers.google.com/workspace/drive/api/guides/manage-uploads)
- [YouTube videos.insert](https://developers.google.com/youtube/v3/docs/videos/insert)
- [Persyaratan pemutar dan unggahan YouTube](https://developers.google.com/youtube/terms/required-minimum-functionality)
