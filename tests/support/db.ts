// Connections for database tests: as `postgres` (to arrange and inspect) and as the
// app's role `app` (what the server uses). Both come from .env.local.
import { randomUUID } from "node:crypto";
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

/**
 * The real connection, except that queries whose text matches `when` fail as if the
 * database had gone down. Transactions are wrapped the same way.
 */
export function failingWhen(sql: Sql, when: RegExp): Sql {
  const wrap = (real: Sql): Sql => {
    const query = (strings: TemplateStringsArray, ...values: unknown[]) =>
      when.test(strings.join("?")) ? Promise.reject(new Error("the database is down (test)")) : real(strings, ...(values as never[]));
    return Object.assign(query, {
      begin: (fn: (tx: Sql) => Promise<unknown>) => real.begin((tx) => fn(wrap(tx as unknown as Sql))),
    }) as unknown as Sql;
  };
  return wrap(sql);
}

/** A user in Supabase Auth, as Auth itself would store it, created some seconds ago. */
export async function authUser(sql: Sql, { id = randomUUID() as string, email = `auth-${unique()}@example.com`, secondsAgo = 0 } = {}): Promise<string> {
  await sql`insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', ${id}::uuid, 'authenticated', 'authenticated', ${email}, now() - make_interval(secs => ${secondsAgo}::int), now())`;
  return id;
}

/** A Supabase Auth user with one live Auth session (and refresh token), as a code check leaves them. */
export async function authUserWithSession(sql: Sql): Promise<string> {
  const id = await authUser(sql);
  const sessionId = randomUUID();
  await sql`insert into auth.sessions (id, user_id, created_at, updated_at) values (${sessionId}::uuid, ${id}::uuid, now(), now())`;
  await sql`insert into auth.refresh_tokens (instance_id, token, user_id, session_id, revoked, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', ${`token-${unique()}`}, ${id}, ${sessionId}::uuid, false, now(), now())`;
  return id;
}

/** How many Auth sessions and refresh tokens a user still has. */
export async function authSessionsOf(sql: Sql, userId: string): Promise<number> {
  const [row] = await sql`select
    (select count(*) from auth.sessions where user_id = ${userId}::uuid) +
    (select count(*) from auth.refresh_tokens where user_id = ${userId}) as n`;
  return Number(row!.n);
}
