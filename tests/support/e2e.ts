// Helpers for end-to-end tests: a signed-in device made directly in the database,
// a network address per test, and codes read from the email catcher.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { admin, unique } from "./db";

export const SESSION_COOKIE = "__Host-session";

let pg: ReturnType<typeof admin> | undefined;
export const db = () => (pg ??= admin());

/** A fresh email address for one test. */
export const freshEmail = (label: string) => `${label}-${unique()}@example.com`;

/** A network address of its own for one test, sent as X-Real-IP. */
export function freshAddress(): string {
  const b = randomBytes(3);
  return `10.${b[0]}.${b[1]}.${b[2]}`;
}

/** Creates an account and a device session for it, and gives the browser its cookie. */
export async function signedInDevice(context: BrowserContext, email = freshEmail("signed-in"), baseURL = "http://localhost:3100") {
  const secret = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(secret).digest();
  const [account] = await db()`
    insert into app.accounts (auth_user_id, email) values (${randomUUID()}::uuid, ${email})
    on conflict (email) do update set email = excluded.email returning id`;
  await db()`insert into app.sessions (secret_hash, account_id) values (${hash}::bytea, ${account!.id}::uuid)`;
  const { hostname } = new URL(baseURL);
  await context.addCookies([{ name: SESSION_COOKIE, value: secret, domain: hostname, path: "/", httpOnly: true, secure: true, sameSite: "Lax" }]);
  return { accountId: account!.id as string, email, secret };
}
