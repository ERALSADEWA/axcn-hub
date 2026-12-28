-- Hanya metadata dan kredensial terenkripsi. Tidak menyimpan isi file.
CREATE TABLE IF NOT EXISTS google_grants (
  service TEXT PRIMARY KEY CHECK(service IN ('drive','youtube')),
  destination TEXT NOT NULL, label TEXT NOT NULL, sealed TEXT NOT NULL,
  updated INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS google_states (
  nonce TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id),
  service TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS google_uploads (
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id),
  service TEXT NOT NULL, destination TEXT NOT NULL, title TEXT NOT NULL,
  mime TEXT NOT NULL, bytes INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0,
  session TEXT, file_id TEXT, visibility TEXT, created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS google_uploads_owner ON google_uploads(account_id,created);
