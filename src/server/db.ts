// The database client. The server connects as `app`, which respects row-level
// security; each request runs in a transaction that records who is asking.
import postgres, { type Sql, type TransactionSql } from "postgres";
import { databaseUrl } from "./env";

let pool: Sql | undefined;

export function db(): Sql {
  // prepare: false keeps it working behind Supabase's transaction pooler.
  pool ??= postgres(databaseUrl(), { prepare: false, max: 5, idle_timeout: 20, onnotice: () => {} });
  return pool;
}

/** Runs fn in a transaction with app.account_id set (or unset, for nobody). */
export function withAccount<T>(accountId: string | null, fn: (tx: TransactionSql) => Promise<T>): Promise<T> {
  return db().begin(async (tx) => {
    if (accountId) await tx`select set_config('app.account_id', ${accountId}, true)`;
    return fn(tx);
  }) as Promise<T>;
}
