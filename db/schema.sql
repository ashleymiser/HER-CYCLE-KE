CREATE TABLE IF NOT EXISTS patients (
  id                 UUID PRIMARY KEY,
  full_name          TEXT NOT NULL,
  phone_number       TEXT NOT NULL UNIQUE,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessments (
  id                       UUID PRIMARY KEY,
  patient_id               UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  cycle_regularity         TEXT,
  cycle_length_days        INTEGER,
  has_acne                 BOOLEAN NOT NULL DEFAULT FALSE,
  has_hirsutism            BOOLEAN NOT NULL DEFAULT FALSE,
  has_alopecia             BOOLEAN NOT NULL DEFAULT FALSE,
  has_metabolic_disorder   BOOLEAN NOT NULL DEFAULT FALSE,
  has_family_history_pcos  BOOLEAN NOT NULL DEFAULT FALSE,
  raw_questionnaire_data   JSONB NOT NULL DEFAULT '{}',
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS assessments_patient_created_idx
  ON assessments (patient_id, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  key      TEXT PRIMARY KEY,
  hits     INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL
);
