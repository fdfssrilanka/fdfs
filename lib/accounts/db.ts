import { Pool, type QueryResultRow } from "pg";

// One pool per server instance (kept on globalThis so dev hot-reloads don't open a new one each time).
const g = globalThis as unknown as { fdfsPool?: Pool; fdfsSchema?: Promise<void> };

function pool(): Pool {
  if (!g.fdfsPool) {
    g.fdfsPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000 });
    g.fdfsPool.on("error", () => {}); // an idle connection dropped by the provider must not crash the server
  }
  return g.fdfsPool;
}

// Idempotent, so a fresh database needs no manual migration step.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS members (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS member_saved (
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('movie', 'theatre')),
  item_id TEXT NOT NULL,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (member_id, kind, item_id)
);
CREATE TABLE IF NOT EXISTS member_login_attempts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL,
  ts TIMESTAMPTZ NOT NULL DEFAULT now(),
  ok BOOLEAN NOT NULL
);
CREATE INDEX IF NOT EXISTS member_login_attempts_email_ts ON member_login_attempts (email, ts);
-- "Forgot password": one-use links for an hour; only the SHA-256 of the link's token is kept.
ALTER TABLE members ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;
CREATE TABLE IF NOT EXISTS member_password_resets (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS member_password_resets_member ON member_password_resets (member_id, created_at);
`;

async function ensureSchema() {
  const c = await pool().connect();
  try {
    await c.query("SELECT pg_advisory_lock(727270)"); // several cold starts may race to create the tables
    await c.query(SCHEMA);
  } finally {
    await c.query("SELECT pg_advisory_unlock(727270)").catch(() => {});
    c.release();
  }
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  g.fdfsSchema ??= ensureSchema().catch((e) => {
    g.fdfsSchema = undefined;
    throw e;
  });
  await g.fdfsSchema;
  return (await pool().query<T>(text, params)).rows;
}
