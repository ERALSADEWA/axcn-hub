-- Mendukung pencabutan sesi: token lama berhenti valid begitu kolom ini
-- berubah untuk akun terkait (dipakai authenticate() di src/auth.js).
ALTER TABLE accounts ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
