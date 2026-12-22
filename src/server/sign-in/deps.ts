import type { Sql } from "postgres";
import type { Auth } from "../auth";

/** What asking for and checking a code need: the database, Auth, the limits key and a log. */
export type SignInDeps = { sql: Sql; auth: Auth; key: Buffer | null; log?: (message: string) => void };

/** Logs that the app itself failed at a step, without the error's parameters. */
export function logFailure(log: (message: string) => void, step: string, error: unknown) {
  log(`sign-in: the app failed ${step}: ${error instanceof Error ? error.message : String(error)}`);
}
