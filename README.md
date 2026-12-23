# AXCN Banten Hub

AXCN Banten Hub membantu anggota Avanza Xenia Community Nusantara Regional Banten membaca pengumuman dan mendaftar kegiatan tanpa mengetik ulang data profil. Pengurus dapat menambah anggota sesuai wilayah dan menerbitkan kabar komunitas.

**Prototipe untuk Tugas 3 FrontendLab ITTS.** Semua data anggota dan agenda merupakan simulasi. Jangan masukkan data pribadi.

[Demo AXCN Banten Hub](https://eralsadewa.github.io/axcn-hub/)

![Beranda AXCN Banten Hub dengan tombol konfirmasi Kopdar Regional Banten, kabar komunitas, dan agenda](https://raw.githubusercontent.com/ERALSADEWA/axcn-hub/main/preview.jpg)

## Fitur

- Cari anggota berdasarkan nama, wilayah, dan tipe mobil.
- Baca pengumuman, beri tanda suka, atau tulis komentar. Hanya pengurus yang bisa menerbitkan pengumuman.
- Konfirmasi Kopdar dari beranda, daftar Kopsan, atau isi jumlah penumpang untuk touring.
- Lihat kendaraan dan daftar kegiatan yang diikuti di halaman Profil.

## Cara menjalankan

Buka `AXCN-Offline.html` untuk mencoba demo tanpa instalasi. Pilih Member di menu Demo, tekan **Konfirmasi hadir**, lalu buka **Profil** untuk memeriksa hasilnya. Konfirmasi ini belum mencatat kehadiran di lokasi.

Untuk menjalankan aplikasi dengan API lokal, instal Node.js dan npm, lalu jalankan dari folder proyek.

```bash
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Untuk menguji proyek dan membuat ulang demo mandiri, jalankan perintah berikut.

```bash
npm run build
node bundle.js
npm test
```

## Teknologi

- React dan JavaScript (JSX) untuk tampilan serta interaksi.
- CSS Custom Properties untuk tema terang, tema gelap, dan tata letak responsif.
- Vite dan Node.js untuk server pengembangan dan API simulasi.

## Struktur proyek

- `src/main.jsx` memuat navigasi, direktori, kabar, acara, dan profil.
- `src/api.js` memilih penyimpanan browser atau API lokal.
- `src/styles/tokens.css` mengatur warna dan tata letak.
- `demo.js` menyediakan data fiktif dan aturan peran.
- `vite.config.js` memasang API lokal.
- `tests/` berisi pengujian aturan akses, pendaftaran, dan tampilan.

## Tim

BIMAKARA, Institut Teknologi Tangerang Selatan. Pembagian kerja awal untuk Tugas 3 meliputi dua peran berikut.

- Eral Shabya Dewantara untuk navigasi, direktori anggota, dan integrasi API anggota.
- Naufal Fatu Rahmadhan untuk kabar komunitas, komentar, dan tampilan status data.

## Batasan demo

Menu Demo menyimulasikan peran pengguna. Data pada demo mandiri hanya tersimpan di browser masing-masing. Versi Vite menyimpan perubahan di `.demo/data.json` melalui API lokal seperti `GET /api/members` dan `POST /api/registrations`. Prototipe ini dibuat dengan bantuan AI dan belum menggunakan autentikasi produksi.
