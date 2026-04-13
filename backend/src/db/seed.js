import { config } from '../config.js';
import { hashPassword } from '../services/authService.js';
import { getDb } from './client.js';

const workflowStepsSeed = [
  { id: 1, actor: 'RS', label: 'Discharge Planning', description: 'Dokter/Perawat mengisi form e-discharge, termasuk obat, diet, dan jadwal kontrol.', color: 'blue', iconKey: 'Stethoscope' },
  { id: 2, actor: 'Sistem', label: 'Data Sync & CDSS', description: 'Sistem menyinkronkan data ke Puskesmas dan menjalankan rule CDSS otomatis.', color: 'purple', iconKey: 'RefreshCw' },
  { id: 3, actor: 'Puskesmas', label: 'Monitoring & Triage', description: 'Petugas Puskesmas melihat dashboard, merespons alert, dan menjadwalkan kunjungan.', color: 'teal', iconKey: 'Activity' },
  { id: 4, actor: 'Kader', label: 'Kunjungan Rumah', description: 'Kader melakukan kunjungan, mengukur vital sign, dan melaporkan via mobile app.', color: 'emerald', iconKey: 'Home' },
  { id: 5, actor: 'Pasien', label: 'Self-Management', description: 'Pasien memantau mandiri: minum obat, cek vital, dan membaca edukasi.', color: 'indigo', iconKey: 'Smartphone' },
  { id: 6, actor: 'Sistem', label: 'Loop CDSS', description: 'Data dari Kader dan Pasien dievaluasi ulang oleh CDSS untuk alert baru.', color: 'rose', iconKey: 'Layers' },
];

function resolveMandatoryPasswordHash(passwordHash, password) {
  if (passwordHash) {
    return passwordHash;
  }

  return hashPassword(password);
}

function resolveOptionalPasswordHash(passwordHash, password) {
  if (passwordHash) {
    return passwordHash;
  }

  if (password) {
    return hashPassword(password);
  }

  return null;
}

function buildBootstrapUsers() {
  const users = [
    {
      username: config.BOOTSTRAP_ADMIN_USERNAME,
      displayName: config.BOOTSTRAP_ADMIN_DISPLAY_NAME,
      passwordHash: resolveMandatoryPasswordHash(config.BOOTSTRAP_ADMIN_PASSWORD_HASH, config.BOOTSTRAP_ADMIN_PASSWORD),
      role: 'superadmin',
      mustChangePassword: false,
      profileSettings: {
        roleLabel: 'Superadmin STC',
        unitName: 'Command Center STC',
        extension: '4300',
      },
    },
  ];

  const stcAdminPasswordHash = resolveOptionalPasswordHash(
    config.BOOTSTRAP_STC_ADMIN_PASSWORD_HASH,
    config.BOOTSTRAP_STC_ADMIN_PASSWORD,
  );

  if (stcAdminPasswordHash) {
    users.push({
      username: config.BOOTSTRAP_STC_ADMIN_USERNAME,
      displayName: config.BOOTSTRAP_STC_ADMIN_DISPLAY_NAME,
      passwordHash: stcAdminPasswordHash,
      role: 'admin',
      mustChangePassword: false,
      profileSettings: {
        roleLabel: 'Admin Sistem STC',
        unitName: 'Pusat Operasional STC',
        extension: '4301',
      },
    });
  }

  return users;
}

async function seedBootstrapUsers(db) {
  const mergeSeededProfileSettings = (seededProfileSettings = {}, existingProfileSettings = {}) => ({
    ...seededProfileSettings,
    ...existingProfileSettings,
  });

  for (const user of buildBootstrapUsers()) {
    const existingUser = await db.get('SELECT id, profile_settings FROM users WHERE username = ? LIMIT 1', [user.username]);

    if (existingUser) {
      const existingProfileSettings = existingUser.profile_settings ? JSON.parse(existingUser.profile_settings) : {};
      const nextProfileSettings = mergeSeededProfileSettings(user.profileSettings, existingProfileSettings);

      if (JSON.stringify(nextProfileSettings) !== JSON.stringify(existingProfileSettings)) {
        await db.run(
          'UPDATE users SET profile_settings = ?, updated_at = ? WHERE id = ?',
          [JSON.stringify(nextProfileSettings), new Date().toISOString(), existingUser.id],
        );
      }

      continue;
    }

    await db.run(
      `INSERT INTO users (username, display_name, password_hash, role, must_change_password, is_active, profile_settings)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      [
        user.username,
        user.displayName,
        user.passwordHash,
        user.role,
        user.mustChangePassword ? 1 : 0,
        user.profileSettings ? JSON.stringify(user.profileSettings) : null,
      ],
    );
  }
}

async function seedWorkflowSteps(db) {
  for (const step of workflowStepsSeed) {
    await db.run(
      `INSERT INTO workflow_steps (id, actor, label, description, color, icon_key)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         actor = EXCLUDED.actor,
         label = EXCLUDED.label,
         description = EXCLUDED.description,
         color = EXCLUDED.color,
         icon_key = EXCLUDED.icon_key`,
      [step.id, step.actor, step.label, step.description, step.color, step.iconKey],
    );
  }
}

export async function seedDatabaseIfNeeded() {
  const db = await getDb();
  await seedBootstrapUsers(db);
  await seedWorkflowSteps(db);
}