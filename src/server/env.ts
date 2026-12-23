// Server secrets. Read only here, by server code; none has a NEXT_PUBLIC_ name, so
// Next.js never puts them in browser code. Locally tests/support/env.mjs writes them;
// in production the deployment chore sets them in Vercel.

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export const databaseUrl = () => required("DATABASE_URL");
export const supabaseUrl = () => required("SUPABASE_URL").replace(/\/+$/, "");
export const supabaseSecretKey = () => required("SUPABASE_SECRET_KEY");

/** The key for keyed hashes, or null when it is missing or shorter than 32 bytes. */
export function limitsKey(): Buffer | null {
  const value = process.env.LIMITS_KEY;
  if (!value) return null;
  const key = Buffer.from(value, "base64url");
  return key.length >= 32 ? key : null;
}

/** The key that makes and checks people's links. Changing it stops every link sent so far. */
export function linksKey(): Buffer {
  const key = Buffer.from(required("LINKS_KEY"), "base64url");
  if (key.length < 32) throw new Error("LINKS_KEY is shorter than 32 bytes");
  return key;
}

/** Whether to read the client's address from x-real-ip (set on Vercel and in tests). */
export const trustProxyHeaders = () => process.env.TRUST_PROXY_HEADERS === "1";

/** What the daily cleanup's caller has to know, or null when it is missing or shorter than 32 characters. */
export function cronSecret(): string | null {
  const value = process.env.CRON_SECRET ?? "";
  return value.length >= 32 ? value : null;
}
