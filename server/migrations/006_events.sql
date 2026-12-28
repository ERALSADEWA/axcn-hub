-- Migrasi kegiatan berdiri sendiri, dapat diterapkan setelah 004.
ALTER TABLE events ADD COLUMN owner TEXT REFERENCES accounts(id);
ALTER TABLE events ADD COLUMN profile_fields TEXT NOT NULL DEFAULT '[]';
ALTER TABLE events ADD COLUMN questions TEXT NOT NULL DEFAULT '[]';
ALTER TABLE events ADD COLUMN method TEXT NOT NULL DEFAULT 'qr' CHECK(method IN ('qr','gps'));
ALTER TABLE events ADD COLUMN center TEXT;
ALTER TABLE events ADD COLUMN is_open INTEGER NOT NULL DEFAULT 0;
ALTER TABLE events ADD COLUMN qr_code TEXT;
ALTER TABLE events ADD COLUMN qr_until INTEGER;
ALTER TABLE registrations ADD COLUMN answers TEXT NOT NULL DEFAULT '{}';
ALTER TABLE registrations ADD COLUMN attended_at INTEGER;
CREATE INDEX registrations_by_account ON registrations(account_id,event_id);
