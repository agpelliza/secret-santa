// Asking for a code, in the order the design gives ("Order of a code request").
// No database transaction is held while Auth is called.
import type { Sql } from "postgres";
import type { Auth } from "../auth";
import { keyedHash, randomSecret, sha256 } from "../keys";
import { looksLikeEmail, normalizeEmail } from "../email";
import type { AuthAnswer } from "../auth";

const describe = (a: AuthAnswer) => (a.kind === "answer" ? `HTTP ${a.status} ${a.errorCode ?? ""}`.trim() : a.kind);

export type RequestCodeDeps = { sql: Sql; auth: Auth; key: Buffer | null; log?: (message: string) => void };

export type RequestCodeResult =
  | { ok: true; email: string; deviceValue: string; unsure: boolean }
  | { ok: false; error: "incomplete" | "cant_send" }
  | { ok: false; error: "refused"; limit: Limit };

/** The limit that refused a request, as begin_code names it. */
export type Limit = "too_soon" | "email_hour" | "network" | "daily";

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

  const [found] = await deps.sql`select app.has_account(${email}) as has_account, app.auth_user_id(${email}) as auth_user_id`;
  // The email's Auth user, if it has one, is passed so the pruning begin_code runs spares it.
  let authUserId = found!.auth_user_id as string | null;
  const [begun] = await deps.sql`select * from app.begin_code(${emailKey}::bytea, ${networkKey}::bytea, ${found!.has_account}::boolean, ${authUserId}::uuid)`;
  if (begun!.outcome !== "ok") return { ok: false, error: "refused", limit: begun!.outcome as Limit };
  const requestId = begun!.request_id as string;

  const createdHere = !authUserId;
  if (!authUserId) {
    const created = await deps.auth.createUser(email);
    if (created.kind !== "answer" || created.status >= 300 || typeof created.body.id !== "string") {
      // Nothing was sent. A user Auth created anyway, after a timeout, is left for pruning.
      await deps.sql`select app.undo_code(${requestId}::bigint)`;
      const invalid = created.kind === "answer" && created.status === 400 && created.errorCode === "validation_failed";
      if (!invalid) log(`sign-in: creating the Auth user failed: ${describe(created)}`);
      return { ok: false, error: invalid ? "incomplete" : "cant_send" };
    }
    authUserId = created.body.id;
  }
  await deps.sql`select app.record_auth_user(${requestId}::bigint, ${authUserId}::uuid)`;

  const sent = await deps.auth.sendCode(email);
  // No answer (in time, or at all): the app can't tell whether the code left, so it
  // counts it as sent.
  const unsure = sent.kind !== "answer";
  if (unsure) log(`sign-in: sending a code got no answer: ${describe(sent)}`);
  if (!unsure && sent.status >= 300) {
    // Auth answered with a failure: nothing was sent, and the earlier code is untouched.
    log(`sign-in: sending a code failed: ${describe(sent)}`);
    await deps.sql`select app.undo_code(${requestId}::bigint)`;
    if (createdHere) await deps.auth.deleteUser(authUserId);
    return { ok: false, error: "cant_send" };
  }

  const deviceValue = randomSecret();
  await deps.sql`select app.code_sent(${requestId}::bigint, ${emailKey}::bytea, ${authUserId}::uuid, ${sha256(deviceValue)}::bytea, ${unsure}::boolean)`;
  return { ok: true, email, deviceValue, unsure };
}
