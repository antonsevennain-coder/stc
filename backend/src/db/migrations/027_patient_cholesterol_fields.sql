ALTER TABLE patients ADD COLUMN IF NOT EXISTS cholesterol REAL;

ALTER TABLE vital_history ADD COLUMN IF NOT EXISTS cholesterol REAL;

ALTER TABLE self_check_entries ADD COLUMN IF NOT EXISTS cholesterol REAL;
