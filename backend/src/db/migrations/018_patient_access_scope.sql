ALTER TABLE patients ADD COLUMN IF NOT EXISTS source_hospital TEXT;

UPDATE patients
SET source_hospital = 'RSUD Kabupaten Subang'
WHERE source_hospital IS NULL OR source_hospital = '';

ALTER TABLE sync_logs ADD COLUMN IF NOT EXISTS patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_patients_source_hospital
ON patients (source_hospital);

CREATE INDEX IF NOT EXISTS idx_patients_follow_up_facility
ON patients (follow_up_facility);

CREATE INDEX IF NOT EXISTS idx_sync_logs_patient_id
ON sync_logs (patient_id);