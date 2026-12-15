"use server";

import { cookies, headers } from "next/headers";
import { createAuth } from "@/server/auth";
import { cookieOptions, encodeSignIn, SIGN_IN_COOKIE, SIGN_IN_MAX_AGE } from "@/server/cookies";
import { db } from "@/server/db";
import { limitsKey } from "@/server/env";
import { networkAddress } from "@/server/network";
import { requestCode } from "@/server/sign-in/request-code";

export type EmailStepState = { email: string; error: "incomplete" | "cant_send" | null };

export async function askForCode(_previous: EmailStepState, form: FormData): Promise<EmailStepState> {
  const raw = String(form.get("email") ?? "");
  const result = await requestCode(raw, networkAddress(await headers()), { sql: db(), auth: createAuth(), key: limitsKey() });
  if (!result.ok) return { email: raw, error: result.error };
  (await cookies()).set(SIGN_IN_COOKIE, encodeSignIn({ email: result.email, step: "code", value: result.deviceValue }), cookieOptions(SIGN_IN_MAX_AGE));
  return { email: result.email, error: null };
}
