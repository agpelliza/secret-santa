// The request proxy. It never touches the database: it only looks for the session
// cookie, so public pages stay static. Pages for signed-in people check the session.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/server/cookies";

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/games", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/"] };
