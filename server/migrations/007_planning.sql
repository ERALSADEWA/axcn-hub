-- Jalankan sekali setelah 006. Urutan pendaftaran ditentukan oleh urutan INSERT.
ALTER TABLE events ADD COLUMN capacity INTEGER CHECK(capacity BETWEEN 1 AND 10000);
ALTER TABLE events ADD COLUMN cancelled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE events ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE registrations ADD COLUMN corrected_by TEXT REFERENCES accounts(id);
ALTER TABLE registrations ADD COLUMN correction_reason TEXT;

CREATE TABLE attendance_changes (
 id INTEGER PRIMARY KEY, event_id TEXT NOT NULL, account_id TEXT NOT NULL,
 actor_id TEXT NOT NULL, reason TEXT NOT NULL, old_time INTEGER, new_time INTEGER,
 changed_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TRIGGER log_attendance_change AFTER UPDATE OF corrected_by ON registrations
WHEN NEW.corrected_by IS NOT NULL
BEGIN
 INSERT INTO attendance_changes(event_id,account_id,actor_id,reason,old_time,new_time)
 VALUES(NEW.event_id,NEW.account_id,NEW.corrected_by,NEW.correction_reason,OLD.attended_at,NEW.attended_at);
END;
