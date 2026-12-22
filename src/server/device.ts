import { cookies } from "next/headers";
import { DEVICE_COOKIE } from "./cookies";
import { sha256 } from "./keys";

/** What the database knows this browser by when it opens links, or null if it keeps no cookie. */
export async function thisDevice(): Promise<Buffer | null> {
  const secret = (await cookies()).get(DEVICE_COOKIE)?.value;
  return secret && /^[\w-]{43}$/.test(secret) ? sha256(secret) : null;
}
