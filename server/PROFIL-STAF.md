# Profil khusus pengelola web

Versi ini memisahkan akses pengelola dari keanggotaan klub. Data formulir asli, sandi dan cadangan D1 tetap di luar Git.

## Penerapan

1. Periksa salinan D1 terbaru, uji pemulihan dan bandingkan data sebelum serta sesudah migrasi pada salinan. Pastikan skema 004 ada. Migrasi 009 tidak bergantung pada draf 005. Terapkan ke staging terlebih dahulu.
2. Pasang backend dari paket rilis tanpa mengaktifkan AXCN_STAFF_PROFILES. Pastikan login anggota lama tetap berfungsi.
3. Terapkan seluruh 009_profiles.sql sekali dalam satu batch D1. Jangan memecah trigger di setiap titik koma. Perubahan ini mengganti tabel members dengan view yang hanya mencakup anggota. Tabel account_profiles menyimpan profil anggota dan staf. Kolom accounts.member_id tetap merujuk ID profil yang sama. Data wilayah dan mobil lama disalin sebelum kolom lama diganti. Jangan jalankan ulang seed.
4. Periksa PRAGMA foreign_key_check, jumlah anggota, login lama dan pembuatan anggota. Aktifkan AXCN_STAFF_PROFILES=1 di proyek API Vercel lalu deploy ulang. Uji Ertiga dan verifikasi bahwa respons profil untuk anggota memuat staffOnly bernilai false. Rilis frontend yang sesuai.
5. Baru setelah pengecekan tersebut, buat profil staf dan akun admin dalam satu transaksi melalui pengelola D1 berwenang. Gunakan nama pilihan pemilik, email pribadi unik dan sandi baru yang di-hash dengan bcrypt. Staf memakai kind staff, area dan car NULL. Tidak ada akun staf otomatis dalam migrasi maupun tombol pendaftaran publik.
6. Pastikan login pribadi mengembalikan role admin dan staffOnly true. Pastikan direktori, daftar tanpa akun, daftar peserta dan statistik tidak memuat profil staf. Staf mengelola kegiatan dan tidak menjadi peserta menggunakan akun ini. Verifikasi pemilik lalu atur AXCN_GOOGLE_OWNER_ID dari accounts.id di backend. Konfirmasi akses pemulihan sebelum mengamankan akun demo dan mencabut sesi lamanya.
7. Sebelum memuat data nyata, tinjau siapa saja yang masih punya akses ke akun simulasi. Batasi akses direktori hanya kepada anggota sah. Migrasi ini tidak memasukkan anggota nyata atau membuat akses dari email formulir.

Jika fitur perlu dinonaktifkan, kembalikan flag ke 0 dan deploy ulang selama akun admin anggota yang sah masih tersedia. Jangan menghapus profil staf atau memulihkan cadangan lama di atas perubahan baru. Penulis data yang memakai UPDATE atau DELETE pada members harus disesuaikan agar menargetkan account_profiles dengan kondisi kind='member'. API anggota saat ini hanya membaca dan menambah anggota.
