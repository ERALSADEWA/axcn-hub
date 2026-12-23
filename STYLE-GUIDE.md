# Panduan tampilan AXCN Banten Hub

Panduan ini mengikuti [CSS prototipe](src/styles/tokens.css) dan [komponen React](src/main.jsx). Identitas resmi komunitas masih menunggu persetujuan pengurus. Gunakan data simulasi saat menguji antarmuka.

## Warna dan kontras

| Token CSS | Terang | Gelap | Fungsi |
| --- | --- | --- | --- |
| --bg | #F2F3F5 | #101114 | Latar halaman |
| --card | #FFFFFF | #1B1D22 | Kartu dan navigasi |
| --ink | #191B20 | #ECEEF2 | Judul dan isi |
| --soft | #59606C | #BDC3CD | Keterangan dan waktu |
| --red | #B91C2E | #FF7781 | Aksi utama, menu aktif dan fokus |
| --on | #FFFFFF | #15151A | Teks di atas tombol utama |
| --line | #DEE1E6 | #3E414A | Pemisah antarbaris |

Rasio berikut dihitung dari luminansi relatif warna solid. Target teks biasa minimal 4,5 banding 1.

| Pasangan teks dan latar | Terang | Gelap |
| --- | ---: | ---: |
| --ink pada --card | 17,23 | 14,52 |
| --on pada --red | 6,43 | 7,11 |
| --soft pada --card | 6,34 | 9,52 |

Tombol konfirmasi di atas ilustrasi memakai teks putih pada #CB2233 dengan rasio 5,50 banding 1. Periksa juga keterbacaan teks di atas ilustrasi setiap kali gambar diganti.

## Tipografi dan jarak

- Gunakan font sistem dengan ukuran dasar 16 px dan tinggi baris 1,5. Judul bagian berukuran 23 px pada desktop dan 21 px di layar kecil. Keterangan memakai 14 px.
- Gunakan --space untuk jarak antarkolom dan ruang dalam kartu. Nilainya 24 px pada desktop dan 18 px hingga lebar 820 px. Sudut kartu memakai --radius sebesar 15 px.
- Pertahankan lebar konten maksimal 1120 px. Pada layar hingga 820 px, susun agenda di bawah kabar dan pindahkan navigasi ke bawah. Pastikan item terakhir tidak tertutup menu.

## Aturan interaksi

1. Tampilkan nama yang dibagikan kepada panitia sebelum tombol Konfirmasi hadir. Setelah berhasil, tampilkan status pendaftaran dan jelaskan bahwa absensi terjadi di lokasi.
2. Beri tinggi minimum 44 px untuk kontrol utama. Pertahankan garis fokus 3 px bagi pengguna keyboard. Menu aktif menggunakan garis dan atribut aria-current selain warna.
3. Saat memuat, gunakan role=status. Saat hasil pencarian kosong, sediakan Hapus filter. Saat pemuatan gagal, jelaskan penyebab lewat role=alert dan tampilkan Coba lagi.
4. Uji tema terang dan gelap dengan keyboard, layar sempit, teks panjang, hasil kosong, serta jaringan lambat. Gunakan akun simulasi pengurus untuk memeriksa tombol penerbitan.

## Dokumentasi komponen Schedule

Schedule menampilkan agenda dan meneruskan pilihan pengguna ke App. DateBlock memformat tanggal ke bahasa Indonesia.

| Prop | Tipe | Wajib | Default | Keterangan |
| --- | --- | --- | --- | --- |
| events | Array<Event> | Ya | Tidak ada | Daftar acara. Tiap objek berisi id unik, name, date (YYYY-MM-DD), place, time (HH.mm) berupa string, serta registered berupa boolean untuk status akun aktif. |
| go | (page: string, id?: string) => void | Ya | Tidak ada | Tombol Lihat semua memanggil go('Acara'). Klik satu agenda memanggil go('Acara', id) agar acara itu tampil paling atas. |

```jsx
// Di dalam App, go mengatur halaman dan fokus acara.
<Schedule
  events={[
    { id: 'kopdar', name: 'Kopdar Regional Banten',
      date: '2026-12-27', time: '08.00', place: 'Tangerang', registered: false }
  ]}
  go={go}
/>
```

## Keputusan teknis

ADR-001 · Menjaga status pendaftaran tetap sama di semua halaman

Konteks: Setelah anggota mengonfirmasi Kopdar, status di Beranda, Acara, dan Profil harus langsung sesuai. Pengguna juga dapat berganti peran dalam demo.

Pilihan: Setiap komponen mengambil dan menyimpan data sendiri, atau App menyimpan data bersama dan meneruskannya lewat props.

Keputusan: Kami memilih App sebagai pemilik state data. App memuat data melalui src/api.js, meneruskan events dan go ke Schedule, lalu memuat ulang data setelah penyimpanan berhasil. Saat peran berubah, App mengosongkan data lama sebelum memuat data peran baru.

Konsekuensi: Schedule cukup menampilkan agenda. Status konfirmasi tidak perlu disalin ke state lokal tiap halaman. Biayanya, perubahan kecil seperti satu komentar juga memuat ulang empat sumber data. Jika jumlah pengguna bertambah, pemuatan ulang dapat dibatasi pada data yang berubah.
