"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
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
} from "@/server/cookies";
import { db } from "@/server/db";
import { limitsKey } from "@/server/env";
import { networkAddress } from "@/server/network";
import { checkCode } from "@/server/sign-in/check-code";
import { requestCode } from "@/server/sign-in/request-code";

export type EmailStepState = { email: string; error: "incomplete" | "cant_send" | null };

export async function askForCode(_previous: EmailStepState, form: FormData): Promise<EmailStepState> {
  const raw = String(form.get("email") ?? "");
  const result = await requestCode(raw, networkAddress(await headers()), { sql: db(), auth: createAuth(), key: limitsKey() });
  if (!result.ok) return { email: raw, error: result.error };
  (await cookies()).set(SIGN_IN_COOKIE, encodeSignIn({ email: result.email, step: "code", value: result.deviceValue }), cookieOptions(SIGN_IN_MAX_AGE));
  return { email: result.email, error: null };
}

export type CodeStepState = { error: "wrong" | "late" | "cant_check" | null; triesLeft?: number };

export async function checkCodeAction(_previous: CodeStepState, form: FormData): Promise<CodeStepState> {
  const jar = await cookies();
  const signIn = decodeSignIn(jar.get(SIGN_IN_COOKIE)?.value);
  if (!signIn || signIn.step !== "code") return { error: "late" };
  const result = await checkCode(String(form.get("code") ?? ""), signIn, networkAddress(await headers()), {
    sql: db(),
    auth: createAuth(),
    key: limitsKey(),
  });
  if (!result.ok) return result.error === "wrong" ? { error: "wrong", triesLeft: result.triesLeft } : { error: result.error };
  jar.set(SIGN_IN_COOKIE, "", expired());
  jar.set(SESSION_COOKIE, result.sessionSecret, cookieOptions(SESSION_MAX_AGE));
  redirect("/games");
}
