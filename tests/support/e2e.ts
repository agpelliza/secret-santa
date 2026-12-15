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

// The email catcher (Mailpit) that local Supabase Auth sends through.
type Mail = { ID: string; Created: string; Subject: string; From: { Name: string; Address: string }; Text: string; HTML: string };

const mailpit = () => process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

/** Every email sent to an address, newest first. */
export async function mailsTo(email: string): Promise<Mail[]> {
  const res = await fetch(`${mailpit()}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  const { messages = [] } = (await res.json()) as { messages?: { ID: string }[] };
  return Promise.all(messages.map(async (m) => (await fetch(`${mailpit()}/api/v1/message/${m.ID}`)).json() as Promise<Mail>));
}

/** Waits for the next email to an address after `count` earlier ones, and returns it. */
export async function nextMail(email: string, count = 0, timeoutMs = 10_000): Promise<Mail> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const mails = await mailsTo(email);
    if (mails.length > count) return mails[0]!;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`No email reached ${email}`);
}

export const codeIn = (mail: Mail) => mail.Text.match(/\b(\d{6})\b/)?.[1] ?? null;

/** How many emails the catcher holds in all. */
export async function mailCount(): Promise<number> {
  const res = await fetch(`${mailpit()}/api/v1/messages?limit=1`);
  return ((await res.json()) as { messages_count: number }).messages_count;
}
