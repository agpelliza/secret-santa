// Checking a code, in the order the design gives: the try is counted first, then
// Auth checks the code with no transaction held, then the result is recorded.
import type { Sql } from "postgres";
import type { Auth, AuthAnswer } from "../auth";
import type { SignIn } from "../cookies";
import { keyedHash, randomSecret, sha256 } from "../keys";

export type CheckCodeDeps = { sql: Sql; auth: Auth; key: Buffer | null; log?: (message: string) => void };

export type CheckCodeResult =
  | { ok: true; sessionSecret: string }
  | { ok: false; error: "wrong"; triesLeft: number }
  | { ok: false; error: "late" | "used_up" | "expired" | "not_six" | "network" | "cant_check" };

export const TRIES_PER_CODE = 5;

const describe = (a: AuthAnswer) => (a.kind === "answer" ? `HTTP ${a.status} ${a.errorCode ?? ""}`.trim() : a.kind);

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

  const [taken] = await deps.sql`select * from app.take_try(${emailKey}::bytea, ${networkKey}::bytea, ${deviceHash}::bytea)`;
  if (taken!.outcome === "network") return { ok: false, error: "network" };
  if (taken!.outcome === "used_up") return { ok: false, error: "used_up" };
  if (taken!.outcome === "expired") return { ok: false, error: "expired" };
  if (taken!.outcome !== "ok") return { ok: false, error: "late" };

  const verified = await deps.auth.verifyCode(signIn.email, code);
  // Fail closed: only an Auth that couldn't answer gives the try back. Any other answer
  // that isn't success is a wrong try, so a change in Auth can never lift the limits.
  if (verified.kind !== "answer" || verified.status >= 500 || verified.status === 429) {
    log(`sign-in: checking a code failed: ${describe(verified)}`);
    await deps.sql`select app.give_back_try(${emailKey}::bytea, ${taken!.check_id}::bigint)`;
    return { ok: false, error: "cant_check" };
  }
  if (verified.status >= 300) {
    if (verified.errorCode !== "otp_expired") log(`sign-in: unexpected answer to a code, counted as wrong: ${describe(verified)}`);
    const triesLeft = TRIES_PER_CODE - (taken!.tries_used as number);
    return triesLeft > 0 ? { ok: false, error: "wrong", triesLeft } : { ok: false, error: "used_up" };
  }

  const user = verified.body.user as { id?: string } | undefined;
  const authUserId = user?.id ?? (taken!.auth_user_id as string);
  const sessionSecret = randomSecret();
  await deps.sql.begin(async (tx) => {
    await tx`select app.code_right(${emailKey}::bytea, ${taken!.check_id}::bigint)`;
    const [account] = await tx`select app.sign_in(${authUserId}::uuid, ${signIn.email}) as id`;
    await tx`select app.start_session(${account!.id}::uuid, ${sha256(sessionSecret)}::bytea)`;
  });
  // The app's device session replaces Auth's, so Auth's ends here (best effort).
  if (typeof verified.body.access_token === "string") void deps.auth.logout(verified.body.access_token).catch(() => {});
  return { ok: true, sessionSecret };
}
