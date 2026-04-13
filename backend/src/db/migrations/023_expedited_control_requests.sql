ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_status TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_requested_at TIMESTAMPTZ;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_requested_by_role TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_requested_by_name TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_reason TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_preferred_date TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_sla_hours INTEGER;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_sla_due_at TIMESTAMPTZ;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_response_at TIMESTAMPTZ;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_response_by_name TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS expedited_control_response_note TEXT;

UPDATE patients
SET expedited_control_status = COALESCE(expedited_control_status, ''),
    expedited_control_requested_by_role = COALESCE(expedited_control_requested_by_role, ''),
    expedited_control_requested_by_name = COALESCE(expedited_control_requested_by_name, ''),
    expedited_control_reason = COALESCE(expedited_control_reason, ''),
    expedited_control_preferred_date = COALESCE(expedited_control_preferred_date, ''),
    expedited_control_response_by_name = COALESCE(expedited_control_response_by_name, ''),
    expedited_control_response_note = COALESCE(expedited_control_response_note, '')
WHERE expedited_control_status IS NULL
   OR expedited_control_requested_by_role IS NULL
   OR expedited_control_requested_by_name IS NULL
   OR expedited_control_reason IS NULL
   OR expedited_control_preferred_date IS NULL
   OR expedited_control_response_by_name IS NULL
   OR expedited_control_response_note IS NULL;