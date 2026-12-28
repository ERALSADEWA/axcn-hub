-- Jalankan sekali, dalam satu batch D1. Semua ID dan tautan accounts tetap sama.
-- Salin nilai ke kolom yang menerima NULL sebelum mengganti dua kolom lama.
ALTER TABLE members RENAME TO account_profiles;
ALTER TABLE account_profiles ADD COLUMN new_area TEXT REFERENCES areas(name);
ALTER TABLE account_profiles ADD COLUMN new_car TEXT CHECK(new_car IN ('Avanza','Xenia','Ertiga'));
UPDATE account_profiles SET new_area=area, new_car=car;
ALTER TABLE account_profiles DROP COLUMN area;
ALTER TABLE account_profiles DROP COLUMN car;
ALTER TABLE account_profiles RENAME COLUMN new_area TO area;
ALTER TABLE account_profiles RENAME COLUMN new_car TO car;
ALTER TABLE account_profiles ADD COLUMN kind TEXT NOT NULL DEFAULT 'member'
  CHECK ((kind='member' AND area IS NOT NULL AND car IS NOT NULL)
      OR (kind='staff' AND area IS NULL AND car IS NULL));

-- Klien lama juga hanya bisa membaca dan menambahkan anggota komunitas.
CREATE VIEW members AS
  SELECT rowid AS rowid, id, name, area, car FROM account_profiles WHERE kind='member';
CREATE TRIGGER create_member INSTEAD OF INSERT ON members
BEGIN
  INSERT INTO account_profiles(id,name,area,car,kind)
    VALUES(NEW.id,NEW.name,NEW.area,NEW.car,'member');
END;

-- Akun pengelola tidak bisa didaftarkan sebagai peserta melalui API lama.
CREATE TRIGGER participant_is_member BEFORE INSERT ON registrations
WHEN NOT EXISTS (SELECT 1 FROM accounts a JOIN members m ON a.member_id=m.id WHERE a.id=NEW.account_id)
BEGIN
  SELECT RAISE(ABORT,'Peserta harus anggota');
END;
