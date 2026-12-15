// The request proxy. It never touches the database: it only looks for the session
// cookie, so public pages stay static. Pages for signed-in people check the session.
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, SESSION_COOKIE, SESSION_MAX_AGE } from "@/server/cookies";

/** Pages a signed-in device skips, going straight to My games. */
const SIGNED_OUT_ONLY = new Set(["/", "/sign-in"]);

export function proxy(request: NextRequest) {
  const secret = request.cookies.get(SESSION_COOKIE)?.value;
  // Only page loads: form posts (signing out among them) set their own cookies.
  if (!secret || (request.method !== "GET" && request.method !== "HEAD")) return NextResponse.next();
  const response = SIGNED_OUT_ONLY.has(request.nextUrl.pathname)
    ? NextResponse.redirect(new URL("/games", request.url))
    : NextResponse.next();
  // Each visit restarts the cookie's 400 days, as session_account restarts the row's.
  response.cookies.set(SESSION_COOKIE, secret, cookieOptions(SESSION_MAX_AGE));
  return response;
}

// Every page, but not Next.js's own files, files with an extension, or /session/expired,
// which deletes the cookie.
export const config = { matcher: ["/((?!_next/|session/expired|.*\\..*).*)"] };
