import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./cookies";
import { db } from "./db";
import { sha256 } from "./keys";

/** The account this device is signed in to, or null. */
export async function currentAccount(): Promise<string | null> {
  const secret = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!secret) return null;
  const [row] = await db()`select app.session_account(${sha256(secret)}::bytea) as id`;
  return (row?.id as string | null) ?? null;
}
