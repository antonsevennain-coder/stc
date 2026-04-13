import app from './app.js';
import { config, getStartupConfigWarnings } from './config.js';
import { getDb } from './db/client.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabaseIfNeeded } from './db/seed.js';

const port = config.PORT;
const startupWarnings = getStartupConfigWarnings();
const redactedDatabaseUrl = (() => {
  try {
    const parsed = new URL(config.DATABASE_URL);
    if (parsed.password) {
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return '[redacted-invalid-database-url]';
  }
})();

if (startupWarnings.length > 0) {
  console.warn('Peringatan konfigurasi development lokal:');

  for (const warning of startupWarnings) {
    console.warn(`- ${warning}`);
  }

  console.warn('Perbarui backend/.env agar startup berikutnya tidak lagi menampilkan peringatan ini.');
}

try {
  const db = await getDb();
  await db.get('SELECT 1 AS ok');
  await runMigrations();
  await seedDatabaseIfNeeded();

  const server = app.listen(port, () => {
    console.log(`STC backend running on http://localhost:${port}`);
    console.log(`STC database connected to ${redactedDatabaseUrl}`);
    console.log(`STC schema active: ${config.DB_SCHEMA}`);
  });

  server.on('error', (error) => {
    if (error?.code === 'EADDRINUSE') {
      console.error(`Port ${port} sudah dipakai proses lain. Hentikan proses yang memakai port tersebut atau ganti nilai PORT di backend/.env.`);
      process.exit(1);
      return;
    }

    if (error?.code === 'EACCES') {
      console.error(`Backend tidak memiliki izin untuk memakai port ${port}. Ganti nilai PORT di backend/.env ke port yang diizinkan.`);
      process.exit(1);
      return;
    }

    console.error('Terjadi kegagalan saat mulai listen ke port backend.');
    console.error(error);
    process.exit(1);
  });
} catch (error) {
  console.error('Gagal terhubung ke PostgreSQL atau menjalankan migrasi.');
  console.error(`DATABASE_URL: ${redactedDatabaseUrl}`);
  console.error(`DB_SCHEMA: ${config.DB_SCHEMA}`);
  console.error('Jalankan `npm run db:up` dari folder backend atau siapkan PostgreSQL yang setara, lalu ulangi start backend.');
  console.error(error);
  process.exit(1);
}