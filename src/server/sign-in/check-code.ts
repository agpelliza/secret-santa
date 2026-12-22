// Checking a code, in the order the design gives: the try is counted first, then
// Auth checks the code with no transaction held, then the result is recorded.
import { describeAnswer } from "../auth";
import type { SignIn } from "../cookies";
import { logFailure } from "../log";
import type { SignInDeps } from "./deps";
import { keyedHash, randomSecret, sha256 } from "../keys";

export type CheckCodeDeps = SignInDeps;

export type CheckCodeResult =
  | { ok: true; sessionSecret: string }
  | { ok: false; error: "wrong"; triesLeft: number }
  | { ok: false; error: "late" | "used_up" | "expired" | "not_six" | "network" | "cant_check" | "failed" | "accepted_failed" };

export const TRIES_PER_CODE = 5;

export async function checkCode(rawCode: string, signIn: SignIn, network: string, deps: CheckCodeDeps): Promise<CheckCodeResult> {
  const log = deps.log ?? console.error;
  if (!deps.key) {
    log("sign-in: LIMITS_KEY is missing or shorter than 32 bytes; refusing to check codes");
    return { ok: false, error: "cant_check" };
  }
  // Spaces anywhere are ignored; anything else that isn't 6 digits isn't a try.
  const code = rawCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "not_six" };
  const emailKey = keyedHash(deps.key, signIn.email);
  const networkKey = keyedHash(deps.key, network);
  const deviceHash = sha256(signIn.value ?? "");

  const failed = (step: string, error: unknown, result: "failed" | "accepted_failed" = "failed"): CheckCodeResult => {
    logFailure(`sign-in: ${step}`, error, log);
    return { ok: false, error: result };
  };

  // First transaction: count the try. If it fails, nothing was counted.
  let taken;
  try {
    [taken] = await deps.sql`select * from app.take_try(${emailKey}::bytea, ${networkKey}::bytea, ${deviceHash}::bytea)`;
  } catch (error) {
    return failed("counting a try", error);
  }
  if (taken!.outcome === "network") return { ok: false, error: "network" };
  if (taken!.outcome === "used_up") return { ok: false, error: "used_up" };
  if (taken!.outcome === "expired") return { ok: false, error: "expired" };
  if (taken!.outcome !== "ok") return { ok: false, error: "late" };

  const verified = await deps.auth.verifyCode(signIn.email, code);
  // Fail closed: only an Auth that couldn't answer gives the try back. Any other answer
  // that isn't success is a wrong try, so a change in Auth can never lift the limits.
  if (verified.kind !== "answer" || verified.status >= 500 || verified.status === 429) {
    log(`sign-in: checking a code failed: ${describeAnswer(verified)}`);
    try {
      await deps.sql`select app.give_back_try(${emailKey}::bytea, ${taken!.check_id}::bigint)`;
    } catch (error) {
      // The try stays counted.
      return failed("giving a try back", error);
    }
    return { ok: false, error: "cant_check" };
  }
  if (verified.status >= 300) {
    if (verified.errorCode !== "otp_expired") log(`sign-in: unexpected answer to a code, counted as wrong: ${describeAnswer(verified)}`);
    const triesLeft = TRIES_PER_CODE - (taken!.tries_used as number);
    return triesLeft > 0 ? { ok: false, error: "wrong", triesLeft } : { ok: false, error: "used_up" };
  }

  const user = verified.body.user as { id?: string } | undefined;
  const authUserId = user?.id ?? (taken!.auth_user_id as string);
  const sessionSecret = randomSecret();
  try {
    await deps.sql.begin(async (tx) => {
      await tx`select app.code_right(${emailKey}::bytea, ${taken!.check_id}::bigint)`;
      const [account] = await tx`select app.sign_in(${authUserId}::uuid, ${signIn.email}) as id`;
      await tx`select app.start_session(${account!.id}::uuid, ${sha256(sessionSecret)}::bytea)`;
      // The app's device session replaces the session Auth just created, which ends here.
      await tx`select app.end_auth_sessions(${authUserId}::uuid)`;
    });
  } catch (error) {
    // Auth accepted the code, so it is used up and Auth's session ends (each best effort);
    // the device stays signed out.
    await deps.sql`select app.code_used_up(${emailKey}::bytea, ${taken!.check_id}::bigint)`
      .catch((cleanup: unknown) => logFailure("sign-in: using up an accepted code", cleanup, log));
    await deps.sql`select app.end_auth_sessions(${authUserId}::uuid)`
      .catch((cleanup: unknown) => logFailure("sign-in: ending Auth's session after a failed sign-in", cleanup, log));
    return failed("signing in after Auth accepted the code", error, "accepted_failed");
  }
  return { ok: true, sessionSecret };
}

/**
 * A code typed after its step ended (another device asked later, 15 minutes passed, or
 * the row is gone): it is still counted toward the network's failed checks. take_try
 * never spends a try here, since an open code for this device would have kept the step open.
 */
export async function countLateCheck(signIn: SignIn, network: string, deps: CheckCodeDeps): Promise<void> {
  const log = deps.log ?? console.error;
  if (!deps.key) return;
  try {
    await deps.sql`select * from app.take_try(${keyedHash(deps.key, signIn.email)}::bytea, ${keyedHash(deps.key, network)}::bytea, ${sha256(signIn.value ?? "")}::bytea)`;
  } catch (error) {
    logFailure("sign-in: counting a late check", error, log);
  }
}
