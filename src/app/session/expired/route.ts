// Where pages send a device whose session cookie no longer works (revoked, or unused for
// 400 days). It checks again, and deletes the cookie only if the session really is gone,
// so a link here can't sign anyone out.
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { expired, SESSION_COOKIE } from "@/server/cookies";
import { currentAccount } from "@/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (await currentAccount()) return NextResponse.redirect(new URL("/games", request.url));
  (await cookies()).set(SESSION_COOKIE, "", expired());
  return NextResponse.redirect(new URL("/sign-in", request.url));
}
