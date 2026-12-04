-- GDS pada pengukuran lanjutan bersifat opsional: kosong berarti tidak diukur pada saat itu.
-- Sebelumnya nilai lama pasien disalin ke riwayat seolah-olah baru diukur.
ALTER TABLE vital_history ALTER COLUMN gds DROP NOT NULL;
ALTER TABLE self_check_entries ALTER COLUMN gds DROP NOT NULL;

-- Waktu terbit alert dalam format ISO untuk menghitung lama menunggu tindak lanjut.
ALTER TABLE alerts ADD COLUMN IF NOT EXISTS created_at TEXT;
