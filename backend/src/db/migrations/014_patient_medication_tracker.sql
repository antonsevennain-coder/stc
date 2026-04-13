ALTER TABLE patients ADD COLUMN IF NOT EXISTS medication_tracker TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS medication_tracker_updated_at TEXT;