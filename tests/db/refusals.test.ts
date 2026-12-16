// A refused request keeps nothing (organizer-sign-in, task 5.4): no account, no change to
// what was stored about earlier requests, and the address stored nowhere.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { limitsKey } from "@/server/env";
import { keyedHash } from "@/server/keys";
import { requestCode } from "@/server/sign-in/request-code";
import { admin, asApp, freshLimits, unique } from "../support/db";
import { fakeAuth } from "../support/fake-auth";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([freshLimits(pg), pg.end(), app.end()]));
beforeEach(() => freshLimits(pg));
const key = () => limitsKey()!;

/** Everything the app and Auth store, as text, apart from the refusal row a request may add. */
const stored = async () => {
  const [row] = await pg`select
    (select coalesce(json_agg(a order by a.id), '[]') from app.accounts a)::text as accounts,
    (select coalesce(json_agg(c order by c.email_key), '[]') from app.codes c)::text as codes,
    (select coalesce(json_agg(e order by e.id), '[]') from app.code_events e)::text as events,
    (select coalesce(json_agg(u order by u.id), '[]') from auth.users u)::text as users,
    (select coalesce(json_agg(i order by i.id), '[]') from auth.identities i)::text as identities,
    (select coalesce(json_agg(t order by t.id), '[]') from auth.one_time_tokens t)::text as tokens,
    (select coalesce(json_agg(l order by l.id), '[]') from auth.audit_log_entries l)::text as audit`;
  return row as Record<string, string>;
};
const newEvents = (sinceId: number) => pg`select * from app.code_events where id > ${sinceId}::bigint order by id`;
const lastEventId = async () => Number((await pg`select coalesce(max(id), 0) as id from app.code_events`)[0]!.id);

type Arrange = (email: string, network: string) => Promise<unknown>;
const past = (rows: { email?: string; network?: string; kind?: string; hadAccount?: boolean; secondsAgo: number }[]) =>
  Promise.all(rows.map((r) => pg`insert into app.code_events (kind, network_key, email_key, had_account, created_at) values (
    ${r.kind ?? "sent"}, ${keyedHash(key(), r.network ?? `10.250.${unique()}`)}::bytea,
    ${r.kind === "failed_check" ? null : keyedHash(key(), r.email ?? `x-${unique()}@example.com`)}::bytea,
    ${r.kind === "failed_check" ? null : (r.hadAccount ?? false)}::boolean, now() - make_interval(secs => ${r.secondsAgo}::int))`));
const times = (n: number) => Array.from({ length: n }, (_, i) => i);

const limits: [string, string, Arrange][] = [
  ["too soon", "too_soon", (email) => past([{ email, secondsAgo: 30 }])],
  ["five codes this hour", "email_hour", (email) => past(times(5).map((i) => ({ email, secondsAgo: 120 + i * 600 })))],
  ["20 requests from the network", "network", (_, network) => past(times(20).map((i) => ({ network, secondsAgo: 60 + i * 60 })))],
  ["30 failed checks from the network", "network", (_, network) => past(times(30).map((i) => ({ network, kind: "failed_check", secondsAgo: 60 + i * 60 })))],
  ["30 code emails today", "daily", () => past(times(30).map((i) => ({ hadAccount: true, secondsAgo: 3600 + i * 600 })))],
  ["20 codes to new emails today", "daily", () => past(times(20).map((i) => ({ hadAccount: false, secondsAgo: 3600 + i * 600 })))],
];

describe("a refused request", () => {
  for (const [what, limit, arrange] of limits) {
    it(`[accounts/limits-on-sign-in-codes#refused-requests-keep-nothing] by ${what}`, async () => {
      const email = `refused-${unique()}@example.com`;
      const network = `10.251.${unique()}`;
      await arrange(email, network);
      const before = await stored();
      const since = await lastEventId();
      const { auth, calls } = fakeAuth();

      const result = await requestCode(email, network, { sql: app, auth, key: key(), log: () => {} });

      expect(result).toEqual({ ok: false, error: "refused", limit });
      expect(calls).toEqual([]);
      // The only new row is the refusal, with the network's keyed hash and nothing else.
      const added = await newEvents(since);
      expect(added).toHaveLength(1);
      expect(added[0]).toMatchObject({ kind: "refused", email_key: null, auth_user_id: null, had_account: null });
      expect(Buffer.compare(added[0]!.network_key, keyedHash(key(), network))).toBe(0);
      await pg`delete from app.code_events where id > ${since}::bigint`;
      const after = await stored();
      expect(after).toEqual(before);
      for (const text of Object.values(after)) {
        expect(text).not.toContain(email);
        expect(text).not.toContain(network);
      }
    });
  }
});
