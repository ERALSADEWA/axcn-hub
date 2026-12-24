-- Akun demo supaya bisa langsung dites setelah deploy, meniru peran di
-- tabel "Mencoba akun simulasi" pada README. Sandi semua akun: Axcn12345
-- (hash bcrypt di bawah). GANTI SANDI atau hapus akun ini sebelum
-- menyerahkan data asli ke komunitas.

INSERT INTO accounts (id, member_id, login, email, password_hash, role) VALUES
  ('82037439-80d7-495d-8a29-3ef2c2c4284c', '0', 'AX-001', 'ax001@example.com',
   '$2b$10$hYhblnlxGEPiZzB1Ae3R5OzfrU82gq7HqdIQlgZUhokoCvtVqYQQW', 'member'),
  ('23d29551-cf5b-4f1b-94c6-b0cbefd9e3cf', '1', 'AX-002', 'ax002@example.com',
   '$2b$10$hYhblnlxGEPiZzB1Ae3R5OzfrU82gq7HqdIQlgZUhokoCvtVqYQQW', 'admin'),
  ('5a6327aa-3dc6-41b1-810e-564fbb9523cb', '4', 'AX-005', 'ax005@example.com',
   '$2b$10$hYhblnlxGEPiZzB1Ae3R5OzfrU82gq7HqdIQlgZUhokoCvtVqYQQW', 'korwil'),
  ('9ccb8e54-9a48-40c1-84ec-6ddad7bd07a1', '6', 'AX-007', 'ax007@example.com',
   '$2b$10$hYhblnlxGEPiZzB1Ae3R5OzfrU82gq7HqdIQlgZUhokoCvtVqYQQW', 'korwil'),
  ('f21bc2df-e76e-4739-9030-5a88c4ad7319', '7', 'AX-008', 'ax008@example.com',
   '$2b$10$hYhblnlxGEPiZzB1Ae3R5OzfrU82gq7HqdIQlgZUhokoCvtVqYQQW', 'korwil');

INSERT INTO posts (id, author_account_id, author_label, tag, title, body) VALUES
  ('a', '23d29551-cf5b-4f1b-94c6-b0cbefd9e3cf', 'Pengurus Regional', 'Pengumuman',
   'Persiapan kopdar akhir tahun',
   'Kita kumpul di Tangerang pukul 08.00 WIB. Bawa tumbler dan kursi lipat kalau ada. Jangan lupa konfirmasi kehadiran di menu Acara.'),
  ('b', '5a6327aa-3dc6-41b1-810e-564fbb9523cb', 'Korwil Kota Tangerang', 'Tips',
   'Sebelum berangkat konvoi',
   'Cek tekanan ban, lampu, dan persediaan air radiator. Bagikan tips persiapanmu di kolom komentar.');
