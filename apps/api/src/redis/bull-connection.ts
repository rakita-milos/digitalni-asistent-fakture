import { env } from '../config/env';

/**
 * Veza za BullMQ iz `REDIS_URL`.
 *
 * `ioredis` sam parsira URL, ali BullMQ prima opcije — pa ovdje pokrivamo tri slučaja koja se
 * stvarno javljaju kod hostovanih Redis servisa:
 * - `redis://host:6379/0` — lokalni Docker (bez TLS-a),
 * - `rediss://default:pass@host:6379` — Upstash/Redis Cloud (TLS **i** username),
 * - `redis://:pass@host` — stariji zapisi gdje je samo password.
 *
 * Bez `tls` i `username` worker tiho ne uspostavi vezu na `rediss://` (vidi `SETUP_RUNBOOK.md` §7).
 */
export interface BullConnectionOptions {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db?: number;
  tls?: Record<string, never>;
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function bullConnection(redisUrl: string = env.REDIS_URL): BullConnectionOptions {
  const parsed = new URL(redisUrl);
  const dbPath = parsed.pathname.replace(/^\//, '');
  const db = dbPath ? Number(dbPath) : undefined;
  const username = decode(parsed.username);

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    ...(username ? { username } : {}),
    ...(parsed.password ? { password: decode(parsed.password) } : {}),
    ...(db !== undefined && Number.isFinite(db) ? { db } : {}),
    ...(parsed.protocol === 'rediss:' ? { tls: {} } : {}),
  };
}
