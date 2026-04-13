ALTER TABLE patients ADD COLUMN IF NOT EXISTS self_check_draft TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS self_check_draft_updated_at TEXT;