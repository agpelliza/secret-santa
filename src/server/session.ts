import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./cookies";
import { db, withAccount } from "./db";
import { sha256 } from "./keys";

/** The account this device is signed in to, or null. */
export async function currentAccount(): Promise<string | null> {
  const secret = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!secret) return null;
  const [row] = await db()`select app.session_account(${sha256(secret)}::bytea) as id`;
  return (row?.id as string | null) ?? null;
}

/**
 * The signed-in account, for pages for signed-in people. A device with no session cookie
 * goes to sign in; one whose session no longer works goes to /session/expired, since a
 * page can't delete the cookie while it renders.
 */
export async function requireAccount(): Promise<string> {
  const hasCookie = (await cookies()).has(SESSION_COOKIE);
  const accountId = hasCookie ? await currentAccount() : null;
  if (accountId) return accountId;
  redirect(hasCookie ? "/session/expired" : "/sign-in");
}

/** The signed-in account's email, read through row-level security (its own row only). */
export async function accountEmail(accountId: string): Promise<string> {
  const [row] = await withAccount(accountId, (tx) => tx`select email from app.accounts`);
  return (row?.email as string | undefined) ?? "";
}
