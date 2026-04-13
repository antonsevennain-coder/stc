ALTER TABLE alerts ADD COLUMN IF NOT EXISTS action_type TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS recommended_action TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS escalation_target TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS recipients TEXT;

UPDATE alerts
SET
  action_type = CASE
    WHEN message ILIKE '%Rujuk IGD%' OR message ILIKE '%Rujuk Segera ke RS%' OR message ILIKE '%Pertimbangkan Rujuk%' THEN 'REFER_TO_HOSPITAL'
    WHEN message ILIKE '%Telepon Pasien%' THEN 'CALL_PATIENT'
    WHEN message ILIKE '%Hipoglikemia%' THEN 'URGENT_SELF_CARE'
    WHEN message ILIKE '%tidak minum obat%' THEN 'MEDICATION_COUNSELING'
    ELSE COALESCE(action_type, 'FOLLOW_UP')
  END,
  recommended_action = CASE
    WHEN message ILIKE '%Hipertensi Emergensi%' THEN 'Rujuk segera ke IGD/RS dan aktifkan respons emergensi keluarga.'
    WHEN message ILIKE '%Hiperglikemia Berat%' THEN 'Rujuk segera ke RS untuk evaluasi hiperglikemia berat dan stabilisasi.'
    WHEN message ILIKE '%Telepon Pasien%' THEN 'Telepon pasien dan evaluasi kepatuhan obat, diet, dan jadwal kontrol.'
    WHEN message ILIKE '%Hipoglikemia%' THEN 'Instruksikan asupan manis segera dan siapkan rujukan bila gejala menetap.'
    WHEN message ILIKE '%tidak minum obat%' THEN 'Lakukan konseling kepatuhan obat dan pastikan ketersediaan obat di rumah.'
    WHEN message ILIKE '%Pertimbangkan Rujuk%' THEN 'Pertimbangkan rujukan ke RS bila gejala berat terkonfirmasi saat asesmen.'
    ELSE COALESCE(recommended_action, '')
  END,
  escalation_target = CASE
    WHEN message ILIKE '%Rujuk IGD%' THEN 'IGD/RS'
    WHEN message ILIKE '%Rujuk Segera ke RS%' THEN 'RS'
    WHEN message ILIKE '%Pertimbangkan Rujuk%' THEN 'RS/IGD'
    WHEN message ILIKE '%Telepon Pasien%' OR message ILIKE '%tidak minum obat%' THEN 'Monitoring Puskesmas'
    WHEN message ILIKE '%Hipoglikemia%' THEN 'Kader/Keluarga'
    ELSE COALESCE(escalation_target, '')
  END,
  recipients = CASE
    WHEN message ILIKE '%Rujuk IGD%' OR message ILIKE '%Rujuk Segera ke RS%' OR message ILIKE '%Pertimbangkan Rujuk%' THEN '["Koordinator Puskesmas","Kader","Keluarga"]'
    WHEN message ILIKE '%Telepon Pasien%' OR message ILIKE '%tidak minum obat%' THEN '["Kader"]'
    WHEN message ILIKE '%Hipoglikemia%' THEN '["Kader","Keluarga"]'
    ELSE COALESCE(recipients, '[]')
  END
WHERE action_type IS NULL OR recommended_action IS NULL OR escalation_target IS NULL OR recipients IS NULL;