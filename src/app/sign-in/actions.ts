"use server";

import { cookies, headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { createAuth } from "@/server/auth";
import {
  cookieOptions,
  decodeSignIn,
  encodeSignIn,
  expired,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  SIGN_IN_COOKIE,
  SIGN_IN_MAX_AGE,
  type SignIn,
} from "@/server/cookies";
import { db } from "@/server/db";
import { limitsKey } from "@/server/env";
import { networkAddress } from "@/server/network";
import { checkCode, countLateCheck } from "@/server/sign-in/check-code";
import { codeStepOpen } from "@/server/sign-in/code-step";
import { requestCode, type Limit } from "@/server/sign-in/request-code";

/** What requestCode and checkCode need, for this request. */
const signInDeps = () => ({ sql: db(), auth: createAuth(), key: limitsKey() });

/** Sets the sign-in cookie to a step, for an email. */
async function setSignIn(email: string, step: SignIn["step"], value: string | null) {
  (await cookies()).set(SIGN_IN_COOKIE, encodeSignIn({ email, step, value }), cookieOptions(SIGN_IN_MAX_AGE));
}

export type EmailStepState = { email: string; error: "incomplete" | "cant_send" | "failed" | Limit | null };

/** Runs a step; if the app itself fails (not a redirect), logs it and answers `failed`. */
async function orFailed<T>(run: () => Promise<T>, failed: T): Promise<T> {
  try {
    return await run();
  } catch (error) {
    unstable_rethrow(error);
    console.error("sign-in: the app failed:", error);
    return failed;
  }
}

export async function askForCode(_previous: EmailStepState, form: FormData): Promise<EmailStepState> {
  const raw = String(form.get("email") ?? "");
  return orFailed(() => askForCodeStep(raw), { email: raw, error: "failed" });
}

async function askForCodeStep(raw: string): Promise<EmailStepState> {
  const result = await requestCode(raw, networkAddress(await headers()), signInDeps());
  if (!result.ok) return { email: raw, error: result.error === "refused" ? result.limit : result.error };
  await setSignIn(result.email, "code", result.deviceValue);
  // A clean address for the code step, so no earlier step's notice comes back on reload.
  redirect(result.unsure ? "/sign-in?unsure" : "/sign-in");
}

export type CodeStepState = {
  error: "wrong" | "late" | "used_up" | "expired" | "not_six" | "network" | "cant_check" | "failed" | "accepted_failed" | null;
  triesLeft?: number;
  notice?: "resent" | "unsure" | "cant_send" | "failed" | Limit | null;
};

/** The code step's one form action: "check" a code, or "resend" another. */
export async function codeStepAction(previous: CodeStepState, form: FormData): Promise<CodeStepState> {
  return form.get("intent") === "resend"
    ? orFailed(askForAnother, { error: null, notice: "failed" })
    : orFailed(() => checkCodeAction(form), { error: "failed" });
}

/**
 * The code step is over (15 minutes, another device, or no sign-in cookie): back to the
 * email step, filled in when the address is known, with "Pasó mucho tiempo".
 */
async function codeStepOver(signIn: SignIn | null): Promise<never> {
  if (signIn) await setSignIn(signIn.email, "email", null);
  redirect("/sign-in?late");
}

/** The sign-in cookie, if this device's code step is still open; otherwise the step ends. */
async function openCodeStep(): Promise<SignIn> {
  const signIn = decodeSignIn((await cookies()).get(SIGN_IN_COOKIE)?.value);
  if (!signIn || !(await codeStepOpen(db(), limitsKey(), signIn))) return codeStepOver(signIn);
  return signIn;
}

async function askForAnother(): Promise<CodeStepState> {
  const signIn = await openCodeStep();
  const result = await requestCode(signIn.email, networkAddress(await headers()), signInDeps());
  if (!result.ok) return { error: null, notice: result.error === "refused" ? result.limit : result.error === "failed" ? "failed" : "cant_send" };
  await setSignIn(result.email, "code", result.deviceValue);
  return { error: null, notice: result.unsure ? "unsure" : "resent" };
}

async function checkCodeAction(form: FormData): Promise<CodeStepState> {
  const jar = await cookies();
  const network = networkAddress(await headers());
  const signIn = decodeSignIn(jar.get(SIGN_IN_COOKIE)?.value);
  if (!signIn || !(await codeStepOpen(db(), limitsKey(), signIn))) {
    // Still a check for the network's limit, when the cookie names an email.
    if (signIn) await countLateCheck(signIn, network, signInDeps());
    return codeStepOver(signIn);
  }
  const result = await checkCode(String(form.get("code") ?? ""), signIn, network, signInDeps());
  if (!result.ok && result.error === "late") return codeStepOver(signIn);
  if (!result.ok) return result.error === "wrong" ? { error: "wrong", triesLeft: result.triesLeft } : { error: result.error };
  jar.set(SIGN_IN_COOKIE, "", expired());
  jar.set(SESSION_COOKIE, result.sessionSecret, cookieOptions(SESSION_MAX_AGE));
  redirect("/games");
}

/** "Usar otro email" and the header's back button: the email step, filled in. */
export async function useOtherEmail(): Promise<void> {
  const signIn = decodeSignIn((await cookies()).get(SIGN_IN_COOKIE)?.value);
  if (signIn) await setSignIn(signIn.email, "email", null);
  redirect("/sign-in");
}
