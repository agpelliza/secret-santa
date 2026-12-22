// The request proxy. It never touches the database: it only looks at cookies, so public
// pages stay static. Pages for signed-in people check the session, and links the device.
import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions, DEVICE_COOKIE, DEVICE_MAX_AGE, SESSION_COOKIE, SESSION_MAX_AGE } from "@/server/cookies";
import { randomSecret } from "@/server/keys";

/** Pages a signed-in device skips, going straight to My games. */
const SIGNED_OUT_ONLY = new Set(["/", "/sign-in"]);

export function proxy(request: NextRequest) {
  // Only page loads: form posts (signing out among them) set their own cookies.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  const path = request.nextUrl.pathname;
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  const response = session && SIGNED_OUT_ONLY.has(path)
    ? NextResponse.redirect(new URL("/games", request.url))
    : NextResponse.next(path === "/join" ? { status: 404 } : undefined);
  // Each visit restarts the cookie's 400 days, as session_account restarts the row's.
  if (session) response.cookies.set(SESSION_COOKIE, session, cookieOptions(SESSION_MAX_AGE));
  keepDevice(request, response);
  return response;
}

/**
 * A device gets its secret when it opens a link, before anyone confirms: if the answer to
 * "Sí, soy yo" is lost, the link is already tied to a secret this browser keeps. Opening a
 * link or a participant's page restarts its 400 days.
 */
function keepDevice(request: NextRequest, response: NextResponse) {
  const path = request.nextUrl.pathname;
  const opensLink = path.startsWith("/join/");
  if (!opensLink && !path.startsWith("/play/")) return;
  const device = request.cookies.get(DEVICE_COOKIE)?.value || (opensLink ? randomSecret() : null);
  if (device) response.cookies.set(DEVICE_COOKIE, device, cookieOptions(DEVICE_MAX_AGE));
}

// Every page, but not Next.js's own files, files with an extension, or /session/expired,
// which deletes the cookie.
export const config = { matcher: ["/((?!_next/|session/expired|.*\\..*).*)"] };
