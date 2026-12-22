import type { Sql } from "postgres";
import type { Auth } from "../auth";

/** What asking for and checking a code need: the database, Auth, the limits key and a log. */
export type SignInDeps = { sql: Sql; auth: Auth; key: Buffer | null; log?: (message: string) => void };
