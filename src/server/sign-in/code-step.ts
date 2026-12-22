import type { Sql } from "postgres";
import type { SignIn } from "../cookies";
import { keyedHash, sha256 } from "../keys";

/** Whether this device's code step is still open (its latest code, sent here under 15 minutes ago). */
export async function codeStepOpen(sql: Sql, key: Buffer | null, signIn: SignIn | null): Promise<boolean> {
  if (!key || !signIn || signIn.step !== "code" || !signIn.value) return false;
  const [row] = await sql`select app.code_step(${keyedHash(key, signIn.email)}::bytea, ${sha256(signIn.value)}::bytea) as open`;
  return row?.open === true;
}
