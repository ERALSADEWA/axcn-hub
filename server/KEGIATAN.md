# Kegiatan dan absensi AXCN

## Urutan rilis untuk Opung

1. Tarik versi terbaru dari main. Pastikan frontend dan API yang dituju memang milik AXCN. Gunakan staging dengan data uji terlebih dulu.
2. Pastikan skema 004 sudah aktif. Buat cadangan D1 dan cek pemulihannya. Periksa kolom tabel events dan registrations. Terapkan `server/migrations/006_events.sql` **sekali** pada database tujuan. Migrasi ini independen dari draf akun 005. Lanjutkan dengan `server/migrations/007_planning.sql` sekali setelah 006 untuk antrean dan koreksi. Jika 006 sudah aktif, cukup jalankan 007. Periksa keberadaan kolom capacity dan tabel attendance_changes. Jangan jalankan ulang seed.
3. Di proyek Vercel API, set `AXCN_EVENTS_V2=1` pada lingkungan yang sudah dimigrasikan lalu deploy folder server. Tanpa pengaturan ini API lama tetap dipakai. Frontend mendeteksi versi lewat `version: 2` pada data acara. Alamat API dan rewrite tidak berubah.
4. Coba pakai dua akun uji pada dua perangkat. Buat acara hari ini, daftar, buka absensi, uji kode benar, salah, kedaluwarsa, dan lihat daftar. Ulangi untuk lokasi, termasuk izin ditolak dan posisi di luar radius. Jangan gunakan identitas asli saat pengujian.
5. Setelah staging berhasil, ulangi persiapan database dan deployment pada produksi. Jika perlu menghentikan rilis sesudah acara baru dibuat, hentikan penulisan pendaftaran lebih dulu. Server lama mengabaikan pertanyaan tambahan, jadi perbaiki versi baru sebelum membuka kembali pendaftaran.

## Alur

- Superadmin dapat mengelola semua acara. Korwil mengelola acara yang ia buat. Kegiatan ini bersifat regional. Untuk acara yang dibuat Korwil, anggota dari wilayah lain yang mendaftar juga terlihat oleh Korwil pembuatnya.
- Pendaftaran memakai nama, wilayah, dan mobil anggota dari sesi. Jika panitia memintanya, email dan ID login juga berasal dari profil. Peserta dapat meninjau data ini sebelum mendaftar. Nama, wilayah, email, dan ID login pada rekap mengikuti profil terkini. Jawaban tambahan hanya ada di daftar panitia. Anggota lain melihat jumlah peserta dan jumlah hadir.
- Pertanyaan teks dibatasi 300 karakter. Bilangan bulat 0 sampai 999999999. Pilihan tunggal memiliki 2 sampai 12 opsi. Batas 10 pertanyaan per acara. Hindari data sensitif.
- Absensi dibuka manual pada tanggal acara menurut WIB. Satu pendaftaran per akun dan acara. Pendaftaran tidak otomatis menandai peserta hadir.
- QR berisi kode acak tanpa identitas. Kode berlaku 120 detik, dapat diganti atau ditutup. Kamera yang mendukung BarcodeDetector dapat memindainya. Jika tidak, ketik 10 karakter yang ditampilkan panitia. Jangan sebarkan kode ke grup.
- Lokasi memerlukan HTTPS dan izin peserta saat menekan tombol. Jarak maksimal 100 m, akurasi maksimal 50 m dan selisih waktu maksimal 60 detik. Server hanya menyimpan waktu kehadiran. Pastikan log aplikasi dan layanan proxy tidak merekam isi permintaan. Titik kumpul panitia disimpan. Kode bisa diteruskan dan GPS perangkat bisa keliru atau dipalsukan. Untuk bukti kehadiran penting tetap lakukan pengecekan di lokasi.
- Anggota menekan Cek lagi setelah panitia membuka absensi. Panitia menekan Perbarui daftar untuk melihat data terkini. Belum ada sinkronisasi waktu nyata.

## Kontrak API

| Rute | Isi |
| --- | --- |
| GET /api/events | Daftar acara, statistik, status saya, dan kontrol khusus panitia |
| POST /api/events | action create dengan name, type, place, date, time, required, method, center, profileFields dan questions |
| POST /api/registrations | id acara, revision terkini dan answers sesuai key pertanyaan, passengers hanya untuk touring lama |
| POST /api/events | id dan action roster, open atau close untuk panitia |
| POST /api/events | id dan action attend dengan code, atau lat, lng, accuracy, timestamp dalam milidetik |

Semua POST memakai sesi dan header X-AXCN-Request portal. ID akun selalu dari server. Jalankan `node --test server/tests/events.test.js tests/activities.test.js` dari root untuk menguji logika tanpa terhubung ke produksi.

Mode uji Vercel menyimpan simulasi hanya di memori satu tab. Untuk mencoba alur panitia dan anggota pada perangkat yang sama, ganti peran lewat menu di atas. Muat ulang untuk mereset data. Jangan masukkan data pribadi.

## Sprint 8

Selama hanya 006 yang terpasang, API baru tetap melayani alur dasar. Setelah 007, pastikan respons acara menyertakan `planning: true`. Uji dari dua akun pada perangkat terpisah. Buat kuota satu, daftarkan keduanya, batalkan keikutsertaan pertama lalu cek promosi otomatis setelah menyegarkan daftar. Periksa rekam koreksi di `attendance_changes`. Uji juga penutupan absensi ketika QR sedang tampil. Jangan kembalikan backend ke versi yang mengabaikan pembatalan dan kuota saat ada data aktif.

| Aksi POST /api/events | Isian dan aturan |
| --- | --- |
| create | capacity boleh kosong atau 1–10.000 |
| edit | id, revision dan formulir lengkap. Setelah ada peserta, pertanyaan dan pilihan data profil terkunci |
| cancel | id dan revision. Pembatalan menutup kegiatan dan mempertahankan riwayat |
| leave | id kegiatan. Anggota hanya dapat keluar sebelum absen, paling lambat pada hari kegiatan |
| renew | id dan previous berisi QR aktif. Berhenti saat panel ditutup |
| correct | id, participant dari roster, present, previous berisi waktu kehadiran lama atau null, dan reason. Khusus peserta yang mendapat tempat |

Peta memuat area yang dilihat pengurus dari OpenStreetMap setelah tombol dipilih. Lokasi peserta tetap diperiksa oleh API. QR ID di profil hanya penanda, tanpa hak akses atau bukti hadir. Excel berisi semua peserta termasuk antrean, tanpa email, ID login atau jawaban formulir. Pengingat hanya di beranda ketika data dimuat. Peserta perlu memperbarui daftar untuk melihat perubahan.
