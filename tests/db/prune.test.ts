// Pruning Auth users that never signed in, and old rows (organizer-sign-in, task 5.6).
// Pruning runs when a request passes the limits (begin_code).
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asApp, freshLimits, unique } from "../support/db";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([freshLimits(pg), pg.end(), app.end()]));
beforeEach(() => freshLimits(pg));

/** An Auth user, as Auth itself would store it, created some hours ago. */
async function authUser(label: string, hoursAgo: number) {
  const id = randomUUID();
  await pg`insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', ${id}::uuid, 'authenticated', 'authenticated',
            ${`${label}-${unique()}@example.com`}, now() - make_interval(hours => ${hoursAgo}::int), now())`;
  return id;
}
const request = (authUserId: string, kind: "pending" | "sent", minutesAgo: number) =>
  pg`insert into app.code_events (kind, network_key, email_key, auth_user_id, had_account, created_at)
     values (${kind}, ${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, ${authUserId}::uuid, false,
             now() - make_interval(mins => ${minutesAgo}::int))`;
const begin = (exceptUser: string | null) =>
  app`select * from app.begin_code(${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, false, ${exceptUser}::uuid)`;
const remaining = async (ids: string[]) =>
  (await pg`select id from auth.users where id = any(${ids}::uuid[])`).map((r) => r.id as string);

describe("prune_unverified", () => {
  it("spares a user created a moment ago by a request in flight and a user with a recent code", async () => {
    const inFlightNew = await authUser("in-flight", 0);
    await request(inFlightNew, "pending", 0);
    const inFlightOld = await authUser("in-flight-old", 2);
    await request(inFlightOld, "pending", 1);
    const recentCode = await authUser("recent-code", 30);
    await request(recentCode, "sent", 23 * 60);
    const withAccount = await authUser("account", 2);
    await pg`insert into app.accounts (auth_user_id, email) values (${withAccount}::uuid, ${`account-${unique()}@example.com`})`;
    const signingIn = await authUser("signing-in", 2);

    const stalePending = await authUser("stale-pending", 2);
    await request(stalePending, "pending", 3);
    const oldCode = await authUser("old-code", 30);
    await request(oldCode, "sent", 25 * 60);
    const never = await authUser("never", 2);

    const [begun] = await begin(signingIn);
    expect(begun?.outcome).toBe("ok");

    const spared = [inFlightNew, inFlightOld, recentCode, withAccount, signingIn];
    const pruned = [stalePending, oldCode, never];
    expect((await remaining([...spared, ...pruned])).sort()).toEqual([...spared].sort());
  });

  it("spares a user created under an hour ago that no request names yet", async () => {
    const justCreated = await authUser("just-created", 0);
    const signingIn = await authUser("someone-else", 2);
    await begin(signingIn);
    expect(await remaining([justCreated])).toEqual([justCreated]);
  });

  it("spares the Auth user of a request in flight from another request's pruning", async () => {
    const old = await authUser("in-flight-race", 2);
    // Request A has passed begin_code but not yet recorded its Auth user.
    const [a] = await app`select * from app.begin_code(${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, false, ${old}::uuid)`;
    expect(a?.outcome).toBe("ok");
    // Another request prunes meanwhile.
    await begin(null);
    expect(await remaining([old])).toEqual([old]);
  });

  it("deletes at most 20 users at a time", async () => {
    await pg`delete from auth.users u where u.created_at < now() - interval '1 hour'
      and not exists (select 1 from app.accounts a where a.auth_user_id = u.id)`;
    const ids = [];
    for (let i = 0; i < 25; i++) ids.push(await authUser(`batch-${i}`, 2));
    await begin(null);
    expect(await remaining(ids)).toHaveLength(5);
    await begin(null);
    expect(await remaining(ids)).toHaveLength(0);
  });

  it("deletes Auth's audit log entries older than 24 hours", async () => {
    const old = randomUUID();
    const recent = randomUUID();
    await pg`insert into auth.audit_log_entries (instance_id, id, payload, created_at) values
      ('00000000-0000-0000-0000-000000000000', ${old}::uuid, '{}', now() - interval '25 hours'),
      ('00000000-0000-0000-0000-000000000000', ${recent}::uuid, '{}', now() - interval '23 hours')`;
    await begin(null);
    const left = await pg`select id from auth.audit_log_entries where id = any(${[old, recent]}::uuid[])`;
    expect(left.map((r) => r.id)).toEqual([recent]);
  });
});

describe("expired rows", () => {
  it("are deleted by the next request: limit counts and codes older than 24 hours", async () => {
    const oldKey = randomBytes(32);
    const recentKey = randomBytes(32);
    await pg`insert into app.code_events (kind, network_key, created_at) values
      ('refused', ${oldKey}::bytea, now() - interval '25 hours'), ('refused', ${recentKey}::bytea, now() - interval '23 hours')`;
    await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used) values
      (${oldKey}::bytea, gen_random_uuid(), now() - interval '25 hours', 0), (${recentKey}::bytea, gen_random_uuid(), now() - interval '23 hours', 0)`;
    await begin(null);
    const events = await pg`select network_key from app.code_events where network_key in (${oldKey}::bytea, ${recentKey}::bytea)`;
    const codes = await pg`select email_key from app.codes where email_key in (${oldKey}::bytea, ${recentKey}::bytea)`;
    expect(events.map((r) => Buffer.from(r.network_key).equals(recentKey))).toEqual([true]);
    expect(codes.map((r) => Buffer.from(r.email_key).equals(recentKey))).toEqual([true]);
  });

  it("include a code row whose request never settled, 24 hours on", async () => {
    const stuck = randomBytes(32);
    const recent = randomBytes(32);
    await pg`insert into app.codes (email_key, replacing, updated_at) values
      (${stuck}::bytea, true, now() - interval '25 hours'), (${recent}::bytea, true, now() - interval '23 hours')`;
    await begin(null);
    const left = await pg`select email_key from app.codes where email_key in (${stuck}::bytea, ${recent}::bytea)`;
    expect(left.map((r) => Buffer.from(r.email_key).equals(recent))).toEqual([true]);
  });
});
