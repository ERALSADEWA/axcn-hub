# AXCN Banten Hub

AXCN Banten Hub membantu anggota Avanza Xenia Community Nusantara Regional Banten membaca pengumuman dan mendaftar kegiatan tanpa mengetik ulang data profil. Pengurus dapat menambah anggota sesuai wilayah dan menerbitkan kabar komunitas.

**Prototipe untuk Tugas 3 FrontendLab ITTS.** Semua data anggota dan agenda merupakan simulasi. Jangan masukkan data pribadi.

[Beranda dan galeri AXCN Banten](https://axcn-banten-web.vercel.app/) · [Demo GitHub Pages](https://eralsadewa.github.io/axcn-hub/)

### Kegiatan dan absensi

**Anggota** bisa memilih **Perbesar tulisan** di portal. Buka **Acara**, pilih **Saya ikut**, lalu isi pertanyaan tambahan jika ada. **Daftar tunggu** berarti belum mendapat tempat. Tekan **Cek apakah sudah terdaftar** untuk melihat antrean terbaru. Saat tiba, buka acara yang sudah diikuti. Tekan **Absen dengan lokasi** atau gunakan kode dari panitia. Jika kamera tidak tersedia, ketik kode lalu pilih **Catat kehadiran**.

**Panitia** bisa memilih titik kumpul di peta atau mengisi koordinat. Batas lokasi 100 meter. Di panel Panitia, pilih **Ubah kegiatan**, **Salin kegiatan**, atau **Batalkan kegiatan**. Buka daftar peserta untuk mengoreksi kehadiran dengan alasan dan mengunduh rekap Excel. Fitur kuota dan koreksi online memerlukan migrasi 007.


Di [mode uji Superadmin](https://axcn-banten-web.vercel.app/uji/#admin), buka **Acara → Buat kegiatan**. Untuk mencoba langsung, gunakan tanggal hari ini. Buat pertanyaan bila perlu, lalu buka **Panitia → Buka absensi**. Ganti peran ke Anggota di tab yang sama untuk memilih **Saya ikut** dan mencoba absen. Kembali ke Superadmin untuk melihat peserta. Muat ulang untuk menghapus simulasi.

Untuk penggunaan lintas perangkat, ikuti [panduan API dan migrasi kegiatan](server/KEGIATAN.md). Kegiatan online tetap memakai API lama sampai pemilik backend mengaktifkan versi baru. Mode uji terpisah dari data bersama.

![Beranda AXCN Banten Hub dengan tombol konfirmasi Kopdar Regional Banten, kabar komunitas, dan agenda](https://raw.githubusercontent.com/ERALSADEWA/axcn-hub/main/preview.jpg)

## Situs publik dan album lokal

Beranda menampilkan identitas AXCN, tiga wilayah, sejarah, galeri dan agenda simulasi. Pilih **Portal anggota** untuk membuka tampilan pada tangkapan layar di atas. Pilih **Situs publik** untuk kembali.

- GitHub Pages memuat gambar publik dari Vercel saat terhubung. Finder mandiri dan Wi-Fi tetap dapat dibuka tanpa jaringan. Pilih AXCN-Lokal.html di Mac Eral untuk melihat foto tanpa internet.
- Jika folder privat `.demo/album/` tersedia, `node bundle.js` juga membuat `AXCN-Lokal.html` untuk ditinjau lewat Finder. File ini memuat foto anggota. Jangan bagikan atau unggah file tersebut.
- Setelah mengubah tampilan, jalankan build dan buat ulang berkas mandiri sebelum menguji.

## Berbagi agenda

Di **Acara**, pilih **Salin tautan** untuk membagikan halaman publik satu acara. Penerima bisa membaca jadwal tanpa masuk. Tombol **Buka di portal** mempertahankan acara tersebut setelah login. Dari **Profil → Acara saya**, pilih judul untuk melihat rincian.

**Unduh kalender** menghasilkan file .ics dengan waktu mulai WIB, tempat, nama acara simulasi dan tautan publik. Durasi belum tersedia. Unduhan tidak mendaftarkan kehadiran dan tidak menyertakan informasi peserta. Tautan dari demo merujuk ke Vercel, sehingga ID acara harus tersedia di kedua versi.

## Fitur

Di beranda, Superadmin dapat membuka daftar anggota tanpa akun, Korwil melihat jumlah anggota wilayahnya, dan anggota dapat membuka daftar acara yang diikuti. Filter kabar menampilkan pengumuman atau tips. Kembali ke situs publik mengakhiri sesi demo.

- Cari anggota berdasarkan nama, wilayah, dan tipe mobil.
- Baca pengumuman, beri tanda suka, atau tulis komentar. Hanya pengurus yang bisa menerbitkan pengumuman.
- Konfirmasi Kopdar dari beranda, daftar Kopsan, atau isi jumlah penumpang untuk touring.
- Lihat kendaraan dan daftar kegiatan yang diikuti di halaman Profil.

## Mencoba akun simulasi

Masuk dengan nama lengkap, ID atau email fiktif. Contohnya Raka Pradana, AX-001 atau ax001@example.com. Untuk nama yang sama, gunakan ID atau email. Tiga akun awal tersedia melalui tombol cepat.

| Peran | ID demo |
| --- | --- |
| Anggota | AX-001 |
| Korwil Kota Tangerang | AX-005 |
| Dua Korwil Serci | AX-007 dan AX-008 |
| Superadmin | AX-002 |

1. Masuk sebagai Superadmin. Di **Anggota → Kelola akun**, cari Bayu Putra dan pilih **Buat akun**.
2. Catat ID yang muncul, lalu pilih **Keluar**. Masuk dengan ID tersebut dan periksa **Profil**.
3. Korwil dapat menambah data anggota di wilayah sendiri. Pembuatan akun terpisah dan khusus Superadmin.

Endpoint simulasi POST `/api/demo-login` dan GET/POST `/api/accounts` membantu pengujian tanpa kata sandi. Untuk produksi, ganti login simulasi dengan sesi terverifikasi dan periksa hak akses di server. Jangan gunakan data asli.

### Detail anggota dan Google Form

Di Finder atau [Portal demo](https://eralsadewa.github.io/axcn-hub/#portal), pilih **Superadmin → Anggota → Raka Pradana** untuk membuka enam isian contoh. Tekan lagi untuk menutup. Coba **Korwil AX-005** untuk membandingkan Raka di Kota Tangerang dengan Ayu di Tangkab. Anggota biasa hanya melihat nama, wilayah dan mobil. Kedua Korwil Serci memiliki cakupan yang sama.

Nama, wilayah, mobil, nomor anggota resmi, email pengajuan akun dan persetujuan pendataan berasal dari contoh fiktif. Nomor anggota berbeda dari ID login. Anggota yang ditambah manual belum punya isian formulir. Mengisi formulir tidak membuat akun. Jangan memasukkan data pribadi ke demo.

### Meninjau formulir di demo

1. Pilih **Superadmin AX-002 → Anggota**. Cari `BNT-101` dan buka detail Raka. Pengurus dapat mencari nomor dan email hanya untuk formulir dalam cakupannya yang memiliki persetujuan.
2. Pilih **Tandai untuk koreksi**, pilih alasan lalu simpan. Tindakan ini hanya mencatat status, tanpa mengirim pesan atau mengubah jawaban.
3. Pilih **Tinjau ulang** untuk mengembalikan status ke Menunggu. Cocokkan data lalu pilih **Verifikasi data**. Nama akun peninjau dan waktu WIB muncul di detail. Tinjauan tidak memberi hak masuk. Superadmin tetap mengelola akun secara terpisah.
4. Pilih status untuk menyaring hasil. Angka mengikuti pencarian, wilayah dan mobil. Korwil hanya menghitung formulir wilayahnya. **Tanpa formulir** berarti belum ada jawaban yang bisa ditinjau. Nomor anggota dan email bersifat opsional.

Di Finder dan Pages, status simulasi tersimpan di penyimpanan browser jika tersedia. Di Vite lokal, SQLite menyimpan keputusan terakhir dan versi tinjauan. Jika dua pengurus membuka data yang sama, pengurus kedua perlu memuat ulang setelah pengurus pertama menyimpan. Gunakan data uji saja. Vercel mendukung pencarian dan pengurutan direktori. Tombol keputusan demo tidak tersedia di sana.

**Integrasi untuk Opung.** Portal online masih menerima tiga kolom dari `GET /api/members`. Setelah ada verifikasi dan izin untuk pengurus, server dapat menyertakan `intake: { membershipNumber, email, consent }` hanya pada baris yang boleh dibaca Superadmin atau Korwil wilayah tersebut. Gunakan ID internal anggota untuk menghubungkan jawaban terverifikasi, jangan cocokkan berdasarkan nama. Opsi kosong bernilai `null`. Jangan kirim nomor atau email tanpa persetujuan. Pemeriksaan sesi, peran dan wilayah harus dilakukan server sebelum membentuk respons. Simpan Google Sheet secara privat. Tidak ada sinkronisasi otomatis.

## Cara menjalankan

Buka `AXCN-Offline.html` untuk mencoba demo tanpa instalasi. Pilih **Portal anggota → Anggota**, tekan **Konfirmasi hadir**, lalu buka **Profil** untuk memeriksa hasilnya. Konfirmasi ini belum mencatat kehadiran di lokasi.

Untuk menjalankan aplikasi dengan API lokal, gunakan Node.js 24 atau lebih baru dan npm, lalu jalankan dari folder proyek.

```bash
npm ci
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Pilih **Portal anggota → Superadmin**, buka **Anggota**, lalu tambahkan nama fiktif. Hentikan server dengan Ctrl+C dan jalankan kembali `npm run dev`. Cari nama tadi untuk memeriksa bahwa SQLite menyimpan perubahan. Untuk menguji proyek dan membuat ulang demo mandiri, jalankan perintah berikut.

```bash
npm run build
node bundle.js
npm test
```

## Teknologi

- React dan JavaScript (JSX) untuk tampilan serta interaksi.
- CSS Custom Properties untuk tema terang, tema gelap, dan tata letak responsif.
- Vite dan Node.js untuk server pengembangan dan API sementara.
- SQLite melalui modul bawaan `node:sqlite` untuk penyimpanan lokal.

## Struktur proyek

- `src/main.jsx` memuat navigasi, direktori, kabar, acara, dan profil.
- `src/api.js` memilih penyimpanan browser atau API lokal.
- `src/styles/tokens.css` mengatur warna dan tata letak.
- `demo.js` menyediakan data fiktif dan aturan peran.
- `vite.config.js` memasang API lokal dari `local-api.js`.
- `tests/` berisi pengujian aturan akses, pendaftaran, dan tampilan.

## Tim dan pembagian tugas

BIMAKARA, Institut Teknologi Tangerang Selatan

- **Eral Shabya Dewantara** mengerjakan frontend React, integrasi klien HTTP, database anggota dan wilayah, API sementara untuk pengujian lokal, serta dokumentasi dan deployment demo.
- **Naufal Fatu Rahmadhan (Opung)** bertanggung jawab atas API produksi, autentikasi, otorisasi, penyimpanan gambar, database selain anggota dan wilayah, serta deployment backend. Kode API produksi ada di folder [`server/`](server/): Express + Cloudflare D1 (database) + Cloudinary (foto), lengkap dengan migrasi tabel dan pengujian logika. Sudah live di Vercel: https://axcn-hub-api.vercel.app.

## Database lokal

Saat server Vite pertama kali berjalan, aplikasi membuat `.demo/axcn.sqlite` dengan tabel `areas` dan `members`. Delapan anggota fiktif tersebar di tiga wilayah. Jika ada `.demo/data.json` dari versi sebelumnya, aplikasi mengimpor isinya sekali dan membiarkan file asal tetap utuh. Tabel sementara `demo_state` menyimpan kabar, interaksi, agenda dan pendaftaran sebagai JSON. Folder `.demo/` diabaikan Git.

## Panduan integrasi untuk Opung

**Status: diimplementasikan di [`server/`](server/)** (lihat `server/README.md` untuk cara setup D1/Cloudinary dan deploy). Daftar di bawah ini jadi catatan rencana awal; endpoint yang sudah jadi didaftar ulang di `server/README.md` dengan aturan akses per peran.

1. Siapkan login dan sesi. Tentukan hak akses di server dari akun pengguna. Header `x-demo-role` hanya untuk simulasi lokal.
2. Serci adalah satu wilayah dengan dua Korwil. Izinkan beberapa akun Korwil mengacu ke wilayah yang sama. Sepakati pemetaan ID akun ke ID anggota dengan Eral. Hubungkan API ke tabel anggota dan wilayah. Batasi Korwil ke wilayahnya dan tampilkan hanya nama, wilayah dan mobil di direktori publik.
3. Buat migrasi untuk akun, kabar, komentar, suka, acara, pendaftaran dan metadata gambar. Cegah pendaftaran ganda dengan pasangan ID anggota dan acara yang unik. Pisahkan pendaftaran dari absensi.
4. Implementasikan endpoint berikut dengan format respons yang digunakan `src/api.js` dan `demo.js`. Validasi input dan kembalikan kesalahan sebagai `{"error":"pesan"}`.
5. Tambahkan unggah gambar dengan batas ukuran, validasi tipe dan izin akses. Siapkan server uji, dokumentasi variabel lingkungan tanpa kunci rahasia, serta contoh respons untuk Eral.

| Endpoint | Fungsi |
| --- | --- |
| GET /api/profile | Profil akun aktif |
| GET /api/members | Direktori khusus pengguna yang masuk |
| POST /api/members | Tambah anggota dengan `name`, `area`, `car` |
| GET /api/posts dan POST /api/posts | Baca kabar atau terbitkan `title` dan `body` |
| POST /api/likes dan POST /api/comments | Kirim `id` postingan beserta `like` atau `text` |
| GET /api/events | Agenda beserta status pendaftaran akun |
| POST /api/registrations | Kirim `id` acara dan `passengers` untuk touring |

Uji bersama dengan dua akun berbeda. Pastikan perubahan terlihat lintas perangkat, Korwil ditolak saat menambah anggota di luar wilayah, dan pendaftaran ulang tidak membuat baris kedua.

## Batasan demo

GitHub Pages, Finder dan launcher Wi-Fi memakai penyimpanan browser masing-masing. SQLite hanya aktif lewat server lokal Vite. Tombol masuk cepat memungkinkan siapa pun mencoba semua peran. Gunakan data fiktif dan jalankan server di komputer sendiri. Autentikasi produksi dan unggah gambar belum tersedia. Prototipe ini dibuat dengan bantuan AI.

## Mode uji Vercel

Vercel menjalankan `npm run build -- --mode online` dan menyajikan `dist/`. Portal memakai cookie sesi dan meneruskan permintaan `/api` ke backend melalui rewrite. Gunakan hanya akun dan data uji. Mode lokal `npm run dev` tetap memakai SQLite.

## Arsip foto Sprint 3

Beranda membuka anniversary keempat. Ketuk foto untuk memperbesar atau geser untuk berganti perayaan. Bagian Sejarah menampilkan foto Deklarasi beserta empat ulang tahun. Galeri mengelompokkan 13 dokumentasi kegiatan dan tiga gambar identitas. Pilih album untuk menelusuri foto dengan tombol panah atau usapan di layar sentuh.

Arsip rilis 27 Desember 2026 menggunakan berkas yang disetujui dalam `src/album.js`. Pemeriksaan di `src/album-release.js` memastikan isi file sesuai. Sumber foto ada di `.demo/album/` pada Mac Eral atau `src/anniversary/` pada salinan rilis. Keduanya di luar Git. Saat build online, foto terpilih menjadi aset publik di `/album/`. Jangan mengunggah folder album secara keseluruhan. Build Vercel memerlukan arsip. Pada clone tanpa foto, gunakan demo mandiri atau minta pengelola menyiapkan aset rilis.

### Arsip komunitas online

Setelah konfigurasi OAuth dan migrasi 008 aktif, **Profil → Arsip komunitas** tersedia untuk Superadmin dan Korwil. Foto disimpan di folder privat Google Drive. Video masuk ke YouTube dengan pilihan awal privat. Pengurus perlu memeriksa privasi hasil di YouTube Studio. Arsip tidak otomatis muncul di beranda. Ikuti [panduan media Google](server/MEDIA-GOOGLE.md) sebelum menggunakan layanan. Mode uji tidak mengirim file ke akun Google.

### Simulasi moderasi media

Di Finder atau demo lokal, masuk sebagai anggota, buka **Media**, pilih album dan ajukan foto contoh. Keluar lalu masuk sebagai Superadmin AX-002 di tab yang sama. Superadmin dapat membuat album, menyetujui foto, menolak dengan alasan, serta memilih atau melepas satu foto utama. Buka **Situs publik** untuk melihat galeri hasil persetujuan.

Simulasi hanya bertahan hingga halaman dimuat ulang. Foto dan keputusan tidak dikirim ke server. Menu ini belum aktif di versi online. Unggahan profil online tetap terpisah. Integrasi galeri memerlukan API album dan moderasi dengan pemeriksaan peran di server.

### Keamanan portal online · Sprint 4

- Konfigurasi Vercel membatasi skrip dan CSS ke origin portal, melarang halaman dimuat dalam frame dan mempertahankan `no-store` untuk API. Pratinjau foto memakai URL blob dan Cloudinary. Pemutar video hanya diizinkan pada www.youtube-nocookie.com setelah pengguna memilih Pratinjau.
- Portal anggota memakai logo asli dari `src/assets/banten.jpg` di header beranda publik, login dan dashboard. Dashboard menyediakan pencarian kabar, komentar dan filter agenda. Login tidak membuat akun baru.
- GET members memerlukan sesi. GET unlinked-members hanya untuk admin. POST change-password di Profil meminta sandi saat ini lalu mengganti cookie dan mencabut sesi lama. Logout biasa menghapus cookie perangkat ini.
- Portal mengirim `X-AXCN-Request: portal` untuk POST. Backend memeriksa header dan status sesi. Lihat `server/SECURITY.md` bagian Sprint 4 untuk pembaruan Opung tentang rotasi akun demo, Upstash, dan validasi file.
- Integrasi album persisten, moderasi online dan pengelolaan agenda oleh pengurus masih menunggu kontrak API. Foto yang diunggah lewat Profil tidak otomatis diterbitkan.

## Sprint 5 · Aplikasi dan alat pengurus

- Pada Vercel, buka Profil atau bagian bawah situs publik lalu pilih **Pasang AXCN di perangkat**. Jika browser tidak menyediakan dialog pemasangan, ikuti petunjuk perangkat. Ikon dibuat dengan memberi ruang hitam di sekeliling logo asli Banten.
- Saat tidak terhubung, halaman bantuan muncul setelah service worker terpasang. Portal tetap memerlukan internet. Cache aplikasi hanya memuat halaman bantuan, CSS untuk bantuan dan ikon. Finder mandiri tetap menjadi pilihan untuk simulasi tanpa internet.
- Superadmin dapat membuka direktori berdasarkan wilayah dari ringkasan pengurus. Korwil melihat ringkasan wilayah sendiri. Jumlah dihitung dari daftar anggota, bukan jumlah akun login. Pemeriksaan izin tetap dilakukan oleh API.
- Di Profil online, pilih foto, periksa hasil kompresi dan ukuran, lalu unggah atau batalkan. Menu Media simulasi juga memiliki pratinjau, pencarian dan tombol **Tinjau ulang** yang menarik foto dari galeri lokal. Pengelolaan album belum tersinkron ke server.
- Pratinjau YouTube menerima tautan HTTPS video, Shorts dan siaran langsung. Pengguna dapat menghentikan pemutar atau membuka YouTube. Tidak ada pengunggahan otomatis, penyimpanan tautan atau publikasi. Beberapa video membatasi penyematan. Gunakan tautan eksternal apabila diperlukan.
