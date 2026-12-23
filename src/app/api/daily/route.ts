// The address that Vercel calls once a day (see vercel.json) to delete what has reached its
// time. It says nothing but whether it went well.
import { timingSafeEqual } from "node:crypto";
import { cleanUp } from "@/server/clean-up";
import { cronSecret } from "@/server/env";
import { sha256 } from "@/server/keys";

export const dynamic = "force-dynamic";

const answer = (status: 200 | 401 | 500) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  const secret = cronSecret();
  if (!secret) {
    console.error("daily: refused, because CRON_SECRET is missing or shorter than 32 characters");
    return answer(401);
  }
  // Hashes have the same length, so comparing them takes the same time whatever was sent.
  const sent = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(sha256(sent), sha256(`Bearer ${secret}`))) return answer(401);
  return answer((await cleanUp()) ? 200 : 500);
}
