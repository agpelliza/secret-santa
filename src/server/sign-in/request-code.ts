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
  | { ok: false; error: "incomplete" | "cant_send" | "failed" }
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

  const failed = (step: string, error: unknown): RequestCodeResult => {
    log(`sign-in: the app failed ${step}: ${error instanceof Error ? error.message : String(error)}`);
    return { ok: false, error: "failed" };
  };

  // First transaction. If it fails it rolls back: nothing is counted.
  let authUserId: string | null;
  let requestId: string;
  let hasAccount: boolean;
  try {
    const [found] = await deps.sql`select app.has_account(${email}) as has_account, app.auth_user_id(${email}) as auth_user_id`;
    // The email's Auth user, if it has one, is passed so the pruning begin_code runs spares it.
    authUserId = found!.auth_user_id as string | null;
    hasAccount = found!.has_account as boolean;
    const [begun] = await deps.sql`select * from app.begin_code(${emailKey}::bytea, ${networkKey}::bytea, ${hasAccount}::boolean, ${authUserId}::uuid)`;
    if (begun!.outcome !== "ok") return { ok: false, error: "refused", limit: begun!.outcome as Limit };
    requestId = begun!.request_id as string;
  } catch (error) {
    return failed("before recording the request", error);
  }

  // The request is recorded, and the email's code marked as being replaced. Until Auth
  // sends, any failure undoes it; if the undo fails too, the request counts and the mark
  // stays, so no code signs in until a new one is sent.
  const undo = () => deps.sql`select app.undo_code(${requestId}::bigint)`;
  const createdHere = !authUserId;
  try {
    if (!authUserId) {
      const created = await deps.auth.createUser(email);
      if (created.kind !== "answer" || created.status >= 300 || typeof created.body.id !== "string") {
        // Nothing was sent. A user Auth created anyway, after a timeout, is left for pruning.
        await undo();
        const invalid = created.kind === "answer" && created.status === 400 && created.errorCode === "validation_failed";
        if (!invalid) log(`sign-in: creating the Auth user failed: ${describe(created)}`);
        return { ok: false, error: invalid ? "incomplete" : "cant_send" };
      }
      authUserId = created.body.id;
    }
    await deps.sql`select app.record_auth_user(${requestId}::bigint, ${authUserId}::uuid)`;
  } catch (error) {
    await undo().catch((undoError: unknown) => log(`sign-in: undoing the request failed too: ${String(undoError)}`));
    return failed("before sending", error);
  }

  const sent = await deps.auth.sendCode(email);
  // No answer (in time, or at all): the app can't tell whether the code left, so it
  // counts it as sent.
  const unsure = sent.kind !== "answer";
  if (unsure) log(`sign-in: sending a code got no answer: ${describe(sent)}`);
  if (!unsure && sent.status >= 300) {
    // Auth answered with a failure: nothing was sent, and the earlier code is untouched.
    log(`sign-in: sending a code failed: ${describe(sent)}`);
    try {
      await undo();
    } catch (error) {
      return failed("undoing a request whose code wasn't sent", error);
    }
    if (createdHere) await deps.auth.deleteUser(authUserId);
    return { ok: false, error: "cant_send" };
  }

  // Second transaction. If it fails after Auth sent the code, the request counts and the
  // mark stays: neither the emailed code nor the earlier one signs in.
  const deviceValue = randomSecret();
  try {
    await deps.sql`select app.code_sent(${requestId}::bigint, ${emailKey}::bytea, ${authUserId}::uuid, ${sha256(deviceValue)}::bytea, ${unsure}::boolean)`;
  } catch (error) {
    return failed("after the code was sent", error);
  }
  return { ok: true, email, deviceValue, unsure };
}
