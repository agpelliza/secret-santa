// Connections for database tests: as `postgres` (to arrange and inspect) and as the
// app's role `app` (what the server uses). Both come from .env.local.
import postgres, { type Sql } from "postgres";

function url(name: "ADMIN_DATABASE_URL" | "DATABASE_URL"): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing: run node tests/support/env.mjs`);
  return value;
}

export function admin(): Sql {
  return postgres(url("ADMIN_DATABASE_URL"), { prepare: false, max: 4, onnotice: () => {} });
}

export function asApp(): Sql {
  return postgres(url("DATABASE_URL"), { prepare: false, max: 4, onnotice: () => {} });
}

// Runs fn as `app` in a transaction that first records who is asking, as the server does.
export function asAccount<T>(sql: Sql, accountId: string | null, fn: (tx: Sql) => Promise<T>): Promise<T> {
  return sql.begin(async (tx) => {
    if (accountId) await tx`select set_config('app.account_id', ${accountId}, true)`;
    return fn(tx as unknown as Sql);
  }) as Promise<T>;
}

export const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Empties the limit counters, so tests that send codes don't add up toward the daily limits. */
export const freshLimits = (sql: Sql) => sql`delete from app.code_events`;
