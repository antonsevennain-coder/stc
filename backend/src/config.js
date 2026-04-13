import { config as loadEnv } from 'dotenv';
import { z } from 'zod';

loadEnv();

const defaultJwtSecretPlaceholder = 'CHANGE-ME-WITH-A-LONG-RANDOM-SECRET';
const defaultBootstrapPasswordPlaceholder = 'CHANGE-ME-LOCAL-DEV-PASSWORD';
const defaultStcAdminPasswordPlaceholder = 'CHANGE-ME-STC-ADMIN-PASSWORD';
const changeMePattern = /change-me/i;

const isPlaceholderValue = (value, exactPlaceholder) => typeof value === 'string'
  && (value === exactPlaceholder || changeMePattern.test(value));

const booleanFromEnv = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') {
      return value;
    }

    const normalized = String(value).trim().toLowerCase();
    return ['1', 'true', 'yes', 'on'].includes(normalized);
  });

const optionalTrimmedString = (minimumLength = 1) => z.preprocess(
  (value) => {
    if (typeof value !== 'string') {
      return value;
    }

    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  },
  z.string().min(minimumLength).optional(),
);

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().positive().default(4301),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/stc'),
  DB_SSL: booleanFromEnv.default(false),
  DB_SCHEMA: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/).default('mstc'),
  JWT_SECRET: z.string().min(12).default(defaultJwtSecretPlaceholder),
  BOOTSTRAP_ADMIN_USERNAME: z.string().min(1).default('stc-admin'),
  BOOTSTRAP_ADMIN_DISPLAY_NAME: z.string().min(1).default('STC Administrator'),
  BOOTSTRAP_ADMIN_PASSWORD: optionalTrimmedString(8).default(defaultBootstrapPasswordPlaceholder),
  BOOTSTRAP_ADMIN_PASSWORD_HASH: optionalTrimmedString(20),
  BOOTSTRAP_STC_ADMIN_USERNAME: z.string().min(1).default('admin-stc'),
  BOOTSTRAP_STC_ADMIN_DISPLAY_NAME: z.string().min(1).default('Admin Sistem STC'),
  BOOTSTRAP_STC_ADMIN_PASSWORD: optionalTrimmedString(8),
  BOOTSTRAP_STC_ADMIN_PASSWORD_HASH: optionalTrimmedString(20),
  AUTH_TOKEN_TTL: z.string().default('8h'),
  REFRESH_TOKEN_TTL: z.string().default('7d'),
}).superRefine((env, ctx) => {
  const isNonDevRuntime = !['development', 'test'].includes(env.NODE_ENV);

  if (!isNonDevRuntime) {
    return;
  }

  if (isPlaceholderValue(env.JWT_SECRET, defaultJwtSecretPlaceholder)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'JWT_SECRET harus diganti dengan secret acak yang kuat untuk staging/production',
      path: ['JWT_SECRET'],
    });
  }

  if (!env.BOOTSTRAP_ADMIN_PASSWORD_HASH || isPlaceholderValue(env.BOOTSTRAP_ADMIN_PASSWORD_HASH, 'CHANGE-ME')) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'BOOTSTRAP_ADMIN_PASSWORD_HASH harus diisi dengan hash password admin untuk staging/production',
      path: ['BOOTSTRAP_ADMIN_PASSWORD_HASH'],
    });
  }

  if (env.BOOTSTRAP_ADMIN_PASSWORD) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'BOOTSTRAP_ADMIN_PASSWORD plaintext tidak disarankan untuk staging/production; gunakan BOOTSTRAP_ADMIN_PASSWORD_HASH',
      path: ['BOOTSTRAP_ADMIN_PASSWORD'],
    });
  }

  if (env.BOOTSTRAP_STC_ADMIN_PASSWORD) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'BOOTSTRAP_STC_ADMIN_PASSWORD plaintext tidak disarankan untuk staging/production; gunakan BOOTSTRAP_STC_ADMIN_PASSWORD_HASH',
      path: ['BOOTSTRAP_STC_ADMIN_PASSWORD'],
    });
  }
});

export const config = envSchema.parse(process.env);

export function getStartupConfigWarnings(env = config) {
  if (env.NODE_ENV !== 'development') {
    return [];
  }

  const warnings = [];

  if (isPlaceholderValue(env.JWT_SECRET, defaultJwtSecretPlaceholder)) {
    warnings.push(
      'JWT_SECRET masih memakai placeholder. Ganti dengan secret acak yang panjang di backend/.env sebelum environment ini dipakai di luar development lokal.',
    );
  }

  if (isPlaceholderValue(env.BOOTSTRAP_ADMIN_PASSWORD, defaultBootstrapPasswordPlaceholder)) {
    warnings.push(
      'BOOTSTRAP_ADMIN_PASSWORD masih memakai placeholder. Isi password sementara Anda sendiri atau kosongkan dan gunakan BOOTSTRAP_ADMIN_PASSWORD_HASH.',
    );
  }

  if (isPlaceholderValue(env.BOOTSTRAP_STC_ADMIN_PASSWORD, defaultStcAdminPasswordPlaceholder)) {
    warnings.push(
      'BOOTSTRAP_STC_ADMIN_PASSWORD masih memakai placeholder. Isi password admin STC sementara Anda sendiri atau kosongkan jika akun admin-stc tidak ingin diprovisikan otomatis.',
    );
  }

  return warnings;
}