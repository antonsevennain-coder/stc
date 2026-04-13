ALTER TABLE patients ADD COLUMN IF NOT EXISTS assigned_kader_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS assigned_kader_at TEXT;

CREATE INDEX IF NOT EXISTS idx_patients_assigned_kader_user_id
ON patients (assigned_kader_user_id);