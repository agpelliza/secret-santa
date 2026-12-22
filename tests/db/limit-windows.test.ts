// Each limit's time window, at its edges: an event just inside the window counts, one
// just outside doesn't (organizer-sign-in, code review).
import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asApp, freshLimits } from "../support/db";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([freshLimits(pg), pg.end(), app.end()]));
beforeEach(() => freshLimits(pg));

type Row = { kind?: "sent" | "failed_check"; email?: Buffer; network?: Buffer; hadAccount?: boolean; secondsAgo: number };
const past = (rows: Row[]) =>
  Promise.all(rows.map((r) => (r.kind === "failed_check"
    ? pg`insert into app.code_events (kind, network_key, created_at)
        values ('failed_check', ${r.network ?? randomBytes(32)}::bytea, now() - make_interval(secs => ${r.secondsAgo}::int))`
    : pg`insert into app.code_events (kind, network_key, email_key, had_account, created_at)
        values ('sent', ${r.network ?? randomBytes(32)}::bytea, ${r.email ?? randomBytes(32)}::bytea, ${r.hadAccount ?? true}::boolean,
          now() - make_interval(secs => ${r.secondsAgo}::int))`)));
const times = (n: number) => Array.from({ length: n }, (_, i) => i);
const ask = async (email: Buffer, network: Buffer, hasAccount = true) =>
  (await app`select outcome from app.begin_code(${email}::bytea, ${network}::bytea, ${hasAccount}::boolean, null::uuid)`)[0]?.outcome as string;
const check = async (network: Buffer) =>
  (await app`select outcome from app.take_try(${randomBytes(32)}::bytea, ${network}::bytea, ${randomBytes(32)}::bytea)`)[0]?.outcome as string;

const MINUTE = 60;
const HOUR = 3600;
const DAY = 24 * HOUR;

/** [what, scenario, the other events, the edge event's window, the outcome inside it, how to ask] */
type Window = [string, string, (e: Buffer, n: Buffer) => Row[], (e: Buffer, n: Buffer, secondsAgo: number) => Row, number, string, (e: Buffer, n: Buffer) => Promise<string>, string];
const windows: Window[] = [
  ["a minute between codes", "too-soon-for-another-code", () => [], (email, _, s) => ({ email, secondsAgo: s }), MINUTE, "too_soon", ask, "ok"],
  ["5 codes an hour for an email", "too-many-codes-for-one-email", (email) => times(4).map((i) => ({ email, secondsAgo: 2 * MINUTE + i * MINUTE })),
    (email, _, s) => ({ email, secondsAgo: s }), HOUR, "email_hour", ask, "ok"],
  ["20 requests an hour from a network", "too-many-requests-from-one-network", (_, network) => times(19).map((i) => ({ network, secondsAgo: 2 * MINUTE + i })),
    (_, network, s) => ({ network, secondsAgo: s }), HOUR, "network", ask, "ok"],
  ["30 failed checks an hour, asking for a code", "code-request-after-many-failed-checks", (_, network) => times(29).map((i) => ({ kind: "failed_check", network, secondsAgo: 2 * MINUTE + i })),
    (_, network, s) => ({ kind: "failed_check", network, secondsAgo: s }), HOUR, "network", ask, "ok"],
  ["30 failed checks an hour, checking a code", "too-many-wrong-codes-from-one-network", (_, network) => times(29).map((i) => ({ kind: "failed_check", network, secondsAgo: 2 * MINUTE + i })),
    (_, network, s) => ({ kind: "failed_check", network, secondsAgo: s }), HOUR, "network", (_, network) => check(network), "none"],
  ["30 code emails a day", "daily-email-budget-used-up", () => times(29).map((i) => ({ secondsAgo: 2 * HOUR + i })),
    (_e, _n, s) => ({ secondsAgo: s }), DAY, "daily", ask, "ok"],
  ["20 codes a day to new emails", "new-emails-daily-share-used-up", () => times(19).map((i) => ({ hadAccount: false, secondsAgo: 2 * HOUR + i })),
    (_e, _n, s) => ({ hadAccount: false, secondsAgo: s }), DAY, "daily", (email, network) => ask(email, network, false), "ok"],
];

describe("each limit's window", () => {
  for (const [what, scenario, others, edge, window, refused, request, allowed] of windows) {
    for (const [side, secondsAgo, expected] of [["just inside", window - 10, refused], ["just outside", window + 10, allowed]] as const) {
      it(`[accounts/limits-on-sign-in-codes#${scenario}] ${what}: an event ${side} the window`, async () => {
        const email = randomBytes(32);
        const network = randomBytes(32);
        await past([...others(email, network), edge(email, network, secondsAgo)]);
        expect(await request(email, network)).toBe(expected);
      });
    }
  }
});
