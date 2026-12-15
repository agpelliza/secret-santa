// Asking for a code, in the order the design gives ("Order of a code request").
// No database transaction is held while Auth is called.
import type { Sql } from "postgres";
import type { Auth } from "../auth";
import { keyedHash, randomSecret, sha256 } from "../keys";
import { looksLikeEmail, normalizeEmail } from "../email";

export type RequestCodeDeps = { sql: Sql; auth: Auth; key: Buffer | null; log?: (message: string) => void };

export type RequestCodeResult =
  | { ok: true; email: string; deviceValue: string }
  | { ok: false; error: "incomplete" | "cant_send" };

export async function requestCode(rawEmail: string, network: string, deps: RequestCodeDeps): Promise<RequestCodeResult> {
  const log = deps.log ?? console.error;
  const email = normalizeEmail(rawEmail);
  if (!looksLikeEmail(email)) return { ok: false, error: "incomplete" };
  if (!deps.key) {
    log("sign-in: LIMITS_KEY is missing or shorter than 32 bytes; refusing to send codes");
    return { ok: false, error: "cant_send" };
  }
  const emailKey = keyedHash(deps.key, email);
  const networkKey = keyedHash(deps.key, network);

  const [hasAccountRow] = await deps.sql`select app.has_account(${email}) as yes`;
  const [begun] = await deps.sql`select * from app.begin_code(${emailKey}::bytea, ${networkKey}::bytea, ${hasAccountRow!.yes}::boolean)`;
  const requestId = begun!.request_id as string;

  const [existing] = await deps.sql`select app.auth_user_id(${email}) as id`;
  let authUserId = existing!.id as string | null;
  if (!authUserId) {
    const created = await deps.auth.createUser(email);
    if (created.kind !== "answer" || created.status >= 300 || typeof created.body.id !== "string") {
      return { ok: false, error: "cant_send" };
    }
    authUserId = created.body.id;
  }
  await deps.sql`select app.record_auth_user(${requestId}::bigint, ${authUserId}::uuid)`;

  const sent = await deps.auth.sendCode(email);
  if (sent.kind !== "answer" || sent.status >= 300) return { ok: false, error: "cant_send" };

  const deviceValue = randomSecret();
  await deps.sql`select app.code_sent(${requestId}::bigint, ${emailKey}::bytea, ${authUserId}::uuid, ${sha256(deviceValue)}::bytea, false)`;
  return { ok: true, email, deviceValue };
}
