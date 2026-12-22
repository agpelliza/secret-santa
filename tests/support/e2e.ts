// Helpers for end-to-end tests: a signed-in device made directly in the database,
// a network address per test, and codes read from the email catcher.
import { randomBytes, randomUUID } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { SESSION_COOKIE } from "../../src/server/cookies";
import { limitsKey as appLimitsKey } from "../../src/server/env";
import { keyedHash, randomSecret, sha256 } from "../../src/server/keys";
import { admin, unique } from "./db";

export { SESSION_COOKIE };
const limitsKey = () => appLimitsKey()!;

let pg: ReturnType<typeof admin> | undefined;
export const db = () => (pg ??= admin());

/** A fresh email address for one test. */
export const freshEmail = (label: string) => `${label}-${unique()}@example.com`;

/** A network address of its own for one test, sent as X-Real-IP. */
export function freshAddress(): string {
  const b = randomBytes(3);
  return `10.${b[0]}.${b[1]}.${b[2]}`;
}

/** Creates an account that no browser is signed in to, and returns its id. */
export async function account(email = freshEmail("account")): Promise<string> {
  const [row] = await db()`insert into app.accounts (auth_user_id, email) values (${randomUUID()}::uuid, ${email}) returning id`;
  return row!.id as string;
}

/** Creates an account and a device session for it, and gives the browser its cookie. */
export async function signedInDevice(context: BrowserContext, email = freshEmail("signed-in"), baseURL = "http://localhost:3100") {
  const secret = randomSecret();
  const hash = sha256(secret);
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

/** Asks for a code on the sign-in page and returns it, read from the email catcher. */
export async function askForCode(page: import("@playwright/test").Page, email: string): Promise<string> {
  const before = (await mailsTo(email)).length;
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();
  await page.getByRole("heading", { level: 1, name: "Escribí el código que te mandamos" }).waitFor();
  return codeIn(await nextMail(email, before))!;
}

/** A 6-digit code that isn't `code`. */
export const wrongCode = (code: string, n = 0) => {
  const candidate = String((Number(code) + 1 + n) % 1_000_000).padStart(6, "0");
  return candidate === code ? String((Number(code) + 2 + n) % 1_000_000).padStart(6, "0") : candidate;
};

/** Types a code on the code step and taps "Entrar". */
export async function typeCode(page: import("@playwright/test").Page, code: string) {
  await page.getByLabel("Código de 6 números").fill(code);
  // Waits for the check's answer, so the next try isn't typed into a form being reset.
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/sign-in"),
    page.getByRole("button", { name: "Entrar" }).click(),
  ]);
}

/** The email's keyed hash, as the app computes it with the test run's LIMITS_KEY. */
export function emailKey(email: string): Buffer {
  return keyedHash(limitsKey(), email.toLowerCase());
}

/** Moves an email's codes and requests back in time, as if `seconds` had passed. */
export async function moveTimeBack(email: string, seconds: number) {
  const key = emailKey(email);
  await db()`update app.codes set sent_at = sent_at - make_interval(secs => ${seconds}::int) where email_key = ${key}::bytea`;
  await db()`update app.code_events set created_at = created_at - make_interval(secs => ${seconds}::int) where email_key = ${key}::bytea`;
}

/** Deletes a __Host- cookie in the browser, as if it had expired or been cleared. */
export async function dropCookie(context: BrowserContext, name: string) {
  await context.clearCookies({ name });
}

/** The network address's keyed hash, as the app computes it. */
export function networkKey(address: string): Buffer {
  return keyedHash(limitsKey(), address);
}

/** Records earlier requests as if they had happened, for testing limits without sending emails. */
export async function pastRequests(rows: { kind: "sent" | "refused" | "failed_check"; email?: string; network?: string; hadAccount?: boolean; secondsAgo: number }[]) {
  for (const r of rows) {
    const email = r.kind === "refused" || !r.email ? null : emailKey(r.email);
    await db()`insert into app.code_events (kind, network_key, email_key, had_account, created_at)
      values (${r.kind}, ${networkKey(r.network ?? "10.255.255.255")}::bytea, ${email}::bytea, ${r.hadAccount ?? null}::boolean,
              now() - make_interval(secs => ${r.secondsAgo}::int))`;
  }
}

/**
 * Runs fn with one of local Supabase's containers stopped or paused, as if that service
 * had failed or stopped answering, and brings it back afterwards.
 */
export async function withService<T>(service: "auth" | "inbucket", state: "stopped" | "paused", fn: () => Promise<T>): Promise<T> {
  const { execFileSync } = await import("node:child_process");
  const name = `supabase_${service}_secret-santa`;
  execFileSync("docker", [state === "stopped" ? "stop" : "pause", name], { stdio: "ignore" });
  try {
    return await fn();
  } finally {
    execFileSync("docker", [state === "stopped" ? "start" : "unpause", name], { stdio: "ignore" });
    if (service === "auth") await waitForAuth();
  }
}

async function waitForAuth() {
  for (let i = 0; i < 60; i++) {
    const answer = await fetch(`${process.env.SUPABASE_URL}/auth/v1/health`, { headers: { apikey: process.env.SUPABASE_SECRET_KEY! } }).catch(() => null);
    if (answer?.ok) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Supabase Auth didn't come back");
}
