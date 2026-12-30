CREATE TABLE IF NOT EXISTS patients (
  id                 TEXT PRIMARY KEY,
  full_name          TEXT NOT NULL,
  phone_number       TEXT NOT NULL UNIQUE,
  pin_hash           TEXT,
  session_version    INTEGER NOT NULL DEFAULT 0,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS assessments (
  id                       TEXT PRIMARY KEY,
  patient_id               TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  cycle_regularity         TEXT,
  cycle_length_days        INTEGER,
  has_acne                 INTEGER NOT NULL DEFAULT 0,
  has_hirsutism            INTEGER NOT NULL DEFAULT 0,
  has_alopecia             INTEGER NOT NULL DEFAULT 0,
  has_metabolic_disorder   INTEGER NOT NULL DEFAULT 0,
  has_family_history_pcos  INTEGER NOT NULL DEFAULT 0,
  raw_questionnaire_data   TEXT NOT NULL DEFAULT '{}',
  created_at               TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS assessments_patient_created_idx
  ON assessments (patient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  key      TEXT PRIMARY KEY,
  hits     INTEGER NOT NULL,
  reset_at TEXT NOT NULL
);
