ALTER TABLE patients ADD COLUMN IF NOT EXISTS workflow_status TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS workflow_note TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS workflow_updated_at TEXT;