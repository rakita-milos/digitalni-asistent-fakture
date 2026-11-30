import { z } from 'zod';

/**
 * Validacija env varijabli pri startu API-ja (§2, §10).
 * `.env` se učitava iz apps/api/.env (dotenv, ne prepisuje postojeće env varijable).
 */
import 'dotenv/config';

if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

const durationPattern = /^(\d+)([smhd])$/;

function parseDuration(secondsValue: string, fallbackSeconds: number): number {
  if (!secondsValue) return fallbackSeconds;
  const match = durationPattern.exec(secondsValue);
  if (!match) {
    throw new Error(`Neispravan format trajanja: "${secondsValue}" (očekivano npr. 15m, 30d)`);
  }
  const amount = Number(match[1] ?? '0');
  const unit = match[2] ?? 's';
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * (multipliers[unit] ?? 1);
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL je obavezan'),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  CORS_ORIGIN: z.string().default(''),
  /// Express trust proxy: broj hopova (1 za Railway/Fly), true/false ili izostavljeno.
  /// Default u produkciji je 1; bez toga rate limit po IP-u postaje globalan iza proxy-ja.
  TRUST_PROXY: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET mora imati najmanje 16 znakova'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET mora imati najmanje 16 znakova'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('30d'),
  RATE_LIMIT_ENABLED: z.enum(['true', 'false']).default('true'),
  SMS_PROVIDER: z.string().default('log'),
  /// Sender ID i HTTP provider (T12-6): `SMS_PROVIDER=http` šalje POST na SMS_HTTP_URL.
  SMS_SENDER_ID: z.string().trim().max(20).optional(),
  SMS_API_KEY: z.string().optional(),
  SMS_HTTP_URL: z.union([z.string().url(), z.literal('')]).optional(),
  SMS_HTTP_TOKEN: z.string().optional(),
  SMS_HTTP_TIMEOUT_MS: z.coerce.number().int().min(1000).max(15000).default(5000),
  /// E-mail: 'log' u razvoju (link se ispiše u log); `http` je generički provajder (Resend/SMTP gateway).
  MAIL_PROVIDER: z.string().default('log'),
  MAIL_FROM: z.string().default('Naplatko <no-reply@naplatko.ba>'),
  MAIL_API_KEY: z.string().optional(),
  MAIL_HTTP_URL: z.union([z.string().url(), z.literal('')]).optional(),
  MAIL_HTTP_TOKEN: z.string().optional(),
  MAIL_HTTP_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(10000),
  /// Bazni URL web aplikacije — koristi se za linkove u e-mailovima.
  WEB_APP_URL: z.string().url().default('http://localhost:3000'),
  /// Reset lozinke: token važi 30 min, jednokratan je (§21.2).
  PASSWORD_RESET_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(1800),
  /// Javni URL API-ja — koristi se za linkove u e-mail/SMS porukama (PDF fakture).
  PUBLIC_API_URL: z.string().url().default('http://localhost:3001'),
  /// HMAC tajna za kratkotrajni PDF link iz poruke; fallback na access secret.
  PDF_LINK_SECRET: z.string().min(16).optional(),
  /// PDF link iz poruke važi najviše 15 min (Pre-Deployment Checklist).
  PDF_LINK_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(900),
  /// GDPR brisanje naloga — može se isključiti bez deploya dok pravnik ne potvrdi tok.
  FEATURE_ACCOUNT_DELETION: z.enum(['true', 'false']).default('true'),
  /// Cloudflare R2 (S3 API) — PDF faktura; bez kredencijala PDF se streamuje.
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().default('digitalni-asistent'),
  R2_ENDPOINT: z.union([z.string().url(), z.literal('')]).optional(),
  R2_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(900),
  /// Monitoring (Sentry): bez DSN-a servis je no-op, greške ostaju u logu.
  SENTRY_DSN: z.union([z.string().url(), z.literal('')]).optional(),
  SENTRY_ENVIRONMENT: z.string().optional(),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0),
  APP_RELEASE: z.string().optional(),
  /// Rizične funkcije se mogu isključiti bez deploya (Pre-Deployment Checklist D).
  FEATURE_FISCAL_ENABLED: z.enum(['true', 'false']).default('true'),
  FEATURE_SMS_ENABLED: z.enum(['true', 'false']).default('true'),
  /// Fiskalizacija: 'mock' dok operater ne odgovori (G0); 'esir' nije implementiran.
  ESIR_MODE: z.enum(['mock', 'esir']).default('mock'),
  OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(300),
});

const parsed = envSchema.parse(process.env);

export const env = {
  ...parsed,
  RATE_LIMIT_ENABLED: parsed.RATE_LIMIT_ENABLED === 'true',
  FEATURE_ACCOUNT_DELETION: parsed.FEATURE_ACCOUNT_DELETION === 'true',
  FEATURE_FISCAL_ENABLED: parsed.FEATURE_FISCAL_ENABLED === 'true',
  FEATURE_SMS_ENABLED: parsed.FEATURE_SMS_ENABLED === 'true',
} as const;

export const ACCESS_TOKEN_TTL_SECONDS = parseDuration(env.JWT_ACCESS_TTL, 900);
export const REFRESH_TOKEN_TTL_SECONDS = parseDuration(env.JWT_REFRESH_TTL, 2592000);
