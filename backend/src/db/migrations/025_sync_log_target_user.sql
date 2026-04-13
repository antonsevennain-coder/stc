ALTER TABLE sync_logs ADD COLUMN IF NOT EXISTS target_user_id INTEGER;

CREATE INDEX IF NOT EXISTS idx_sync_logs_target_user_id
ON sync_logs (target_user_id);