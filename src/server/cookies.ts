// The cookies: the device session, the sign-in step between email and code, and the
// secret that people's links know a device by. All are __Host- cookies: Secure, Path=/, no Domain.

export const SESSION_COOKIE = "__Host-session";
export const SIGN_IN_COOKIE = "__Host-sign-in";
export const DEVICE_COOKIE = "__Host-device";

export const SESSION_MAX_AGE = 400 * 24 * 60 * 60;
export const DEVICE_MAX_AGE = SESSION_MAX_AGE;
export const SIGN_IN_MAX_AGE = 60 * 60;

export const cookieOptions = (maxAge: number) =>
  ({ httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge }) as const;

export type SignIn = { email: string; step: "email" | "code"; value: string | null };

/** The sign-in cookie's value: the email, the step, and the device's sign-in value. */
export function encodeSignIn(signIn: SignIn): string {
  return Buffer.from(JSON.stringify([signIn.email, signIn.step, signIn.value]), "utf8").toString("base64url");
}

/** Reads the sign-in cookie; anything malformed reads as no cookie. */
export function decodeSignIn(raw: string | undefined): SignIn | null {
  if (!raw || raw.length > 1024) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (!Array.isArray(parsed) || parsed.length !== 3) return null;
    const [email, step, value] = parsed as unknown[];
    if (typeof email !== "string" || email.length > 254) return null;
    if (step !== "email" && step !== "code") return null;
    if (value !== null && (typeof value !== "string" || value.length > 64)) return null;
    return { email, step, value };
  } catch {
    return null;
  }
}

/** Deletes a __Host- cookie: browsers only accept it with Secure and Path=/. */
export const expired = () => ({ ...cookieOptions(0), expires: new Date(0) });
