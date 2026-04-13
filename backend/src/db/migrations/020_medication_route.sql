ALTER TABLE medications ADD COLUMN IF NOT EXISTS route TEXT NOT NULL DEFAULT 'Oral (mulut)';

UPDATE medications
SET route = 'Oral (mulut)'
WHERE COALESCE(route, '') = '';