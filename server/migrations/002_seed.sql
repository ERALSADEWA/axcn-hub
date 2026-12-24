-- Data awal sama seperti demo.js (Eral) supaya hasil GET /api/members
-- dan /api/events konsisten antara mode lokal Eral dan produksi ini.

INSERT INTO areas (name) VALUES ('Kota Tangerang'), ('Tangkab'), ('Serci');

INSERT INTO members (id, name, area, car) VALUES
  ('0', 'Raka Pradana',  'Kota Tangerang', 'Avanza'),
  ('1', 'Ayu Lestari',   'Tangkab',        'Xenia'),
  ('2', 'Bayu Putra',    'Serci',          'Xenia'),
  ('3', 'Sinta Dewi',    'Serci',          'Avanza'),
  ('4', 'Dian Ramadhan', 'Kota Tangerang', 'Xenia'),
  ('5', 'Hana Putri',    'Tangkab',        'Avanza'),
  ('6', 'Rizki Maulana', 'Serci',          'Avanza'),
  ('7', 'Lia Utami',     'Serci',          'Xenia');

INSERT INTO events (id, name, type, date, time, place, required, extra) VALUES
  ('kopdar', 'Kopdar Regional Banten', 'Kopdar',  '2026-12-27', '08.00', 'Tangerang', 1, 0),
  ('kopsan',  'Kopsan sore',            'Kopsan',  '2027-01-02', '16.00', 'Serang',    0, 0),
  ('tour',    'Touring pesisir Anyer',  'Touring', '2027-01-10', '06.30', 'Anyer',     0, 1);
