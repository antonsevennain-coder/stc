-- Kesepakatan workshop Pekan 5: alert hanya boleh ditutup bila tindak lanjutnya
-- terdokumentasi. Kolom berikut merekam catatan tindakan, siapa yang menutup, dan kapan.
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS resolution_note TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS resolved_by TEXT;
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS resolved_at TEXT;
