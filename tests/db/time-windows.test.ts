// The time windows outside the limits, each at its edges: 10 seconds inside and 10
// seconds outside (organizer-sign-in, code review sweep).
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asApp, freshLimits, unique } from "../support/db";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([freshLimits(pg), pg.end(), app.end()]));
beforeEach(() => freshLimits(pg));

const device = randomBytes(32);
const ago = (seconds: number) => pg`select now() - make_interval(secs => ${seconds}::int) as at`.then(([r]) => r!.at as Date);
const MINUTE = 60;
const HOUR = 3600;
const DAY = 24 * HOUR;
const edges = (window: number) => [["10 s inside", window - 10, true], ["10 s outside", window + 10, false]] as const;

async function code(emailKey: Buffer, sentSecondsAgo: number, tries = 0) {
  await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash, updated_at)
    values (${emailKey}::bytea, gen_random_uuid(), ${await ago(sentSecondsAgo)}, ${tries}::int, ${device}::bytea, now())`;
}
async function account() {
  const id = randomUUID();
  await pg`insert into app.accounts (id, auth_user_id, email) values (${id}::uuid, ${randomUUID()}::uuid, ${`windows-${unique()}@example.com`})`;
  return id;
}
async function session(accountId: string, lastUsedSecondsAgo: number) {
  const secretHash = randomBytes(32);
  await pg`insert into app.sessions (account_id, secret_hash, last_used_at)
    values (${accountId}::uuid, ${secretHash}::bytea, ${await ago(lastUsedSecondsAgo)})`;
  return secretHash;
}

describe("the code step's 15 minutes", () => {
  for (const [side, seconds, open] of edges(15 * MINUTE)) {
    it(`[accounts/ask-for-a-sign-in-code#code-step-after-15-minutes] ${side}: the step is ${open ? "open" : "over"}`, async () => {
      const emailKey = randomBytes(32);
      await code(emailKey, seconds);
      const [row] = await app`select app.code_step(${emailKey}::bytea, ${device}::bytea) as open`;
      expect(row?.open).toBe(open);
    });
  }
});

describe("tries carried over after a send with no answer", () => {
  for (const [side, seconds, carried] of edges(10 * MINUTE)) {
    it(`[accounts/limits-on-sign-in-codes#tries-after-a-send-that-took-too-long] earlier code sent ${side} 10 minutes`, async () => {
      const emailKey = randomBytes(32);
      await code(emailKey, seconds, 3);
      const [pending] = await pg`insert into app.code_events (kind, network_key, email_key, had_account)
        values ('pending', ${randomBytes(32)}::bytea, ${emailKey}::bytea, true) returning id`;
      await app`select app.code_sent(${pending!.id}::bigint, ${emailKey}::bytea, gen_random_uuid(), ${device}::bytea, true)`;
      const [row] = await pg`select tries_used from app.codes where email_key = ${emailKey}::bytea`;
      expect(row?.tries_used).toBe(carried ? 3 : 0);
    });
  }
});

describe("a device session's 400 days", () => {
  for (const [side, seconds, kept] of edges(400 * DAY)) {
    it(`[accounts/remember-the-device#unused-for-over-400-days] last used ${side}: ${kept ? "still signed in" : "signed out"}`, async () => {
      const secretHash = await session(await account(), seconds);
      const [row] = await app`select app.session_account(${secretHash}::bytea) as account_id`;
      expect(row?.account_id !== null).toBe(kept);
    });

    it(`[accounts/remember-the-device#unused-for-over-400-days] signing in elsewhere ${kept ? "keeps" : "deletes"} a session last used ${side}`, async () => {
      const secretHash = await session(await account(), seconds);
      await app`select app.start_session(${await account()}::uuid, ${randomBytes(32)}::bytea)`;
      expect(await pg`select 1 from app.sessions where secret_hash = ${secretHash}::bytea`).toHaveLength(kept ? 1 : 0);
    });
  }

  for (const [side, seconds, unchanged] of edges(HOUR)) {
    it(`[accounts/remember-the-device#back-after-months] use ${side} an hour after the last ${unchanged ? "leaves" : "moves"} its time`, async () => {
      const secretHash = await session(await account(), seconds);
      await app`select app.session_account(${secretHash}::bytea)`;
      const [row] = await pg`select extract(epoch from now() - last_used_at)::int as age from app.sessions where secret_hash = ${secretHash}::bytea`;
      expect(row!.age > 5).toBe(unchanged);
    });
  }
});

describe("rows kept 24 hours", () => {
  for (const [side, seconds, kept] of edges(DAY)) {
    it(`limit counts, codes and unsettled codes ${side} 24 hours are ${kept ? "kept" : "deleted"}`, async () => {
      const sentKey = randomBytes(32);
      const stuckKey = randomBytes(32);
      const [event] = await pg`insert into app.code_events (kind, network_key, email_key, had_account, created_at)
        values ('sent', ${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, true, ${await ago(seconds)}) returning id`;
      await code(sentKey, seconds);
      await pg`insert into app.codes (email_key, replacing, updated_at) values (${stuckKey}::bytea, true, ${await ago(seconds)})`;
      await app`select * from app.take_try(${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, ${device}::bytea)`;
      expect(await pg`select 1 from app.code_events where id = ${event!.id}::bigint`).toHaveLength(kept ? 1 : 0);
      expect(await pg`select 1 from app.codes where email_key in (${sentKey}::bytea, ${stuckKey}::bytea)`).toHaveLength(kept ? 2 : 0);
    });
  }
});

describe("pruning's windows", () => {
  async function authUser(secondsAgo: number) {
    const id = randomUUID();
    await pg`insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
      values ('00000000-0000-0000-0000-000000000000', ${id}::uuid, 'authenticated', 'authenticated',
              ${`prune-edge-${unique()}@example.com`}, ${await ago(secondsAgo)}, now())`;
    return id;
  }
  const request = async (authUserId: string, kind: "pending" | "sent", secondsAgo: number) =>
    pg`insert into app.code_events (kind, network_key, email_key, auth_user_id, had_account, created_at)
       values (${kind}, ${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, ${authUserId}::uuid, false, ${await ago(secondsAgo)})`;
  const prune = () => app`select * from app.begin_code(${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, false, null::uuid)`;
  const survives = async (id: string) => (await pg`select 1 from auth.users where id = ${id}::uuid`).length === 1;

  for (const [side, seconds, spared] of edges(HOUR)) {
    it(`a user created ${side} an hour ago is ${spared ? "spared" : "pruned"}`, async () => {
      const id = await authUser(seconds);
      await prune();
      expect(await survives(id)).toBe(spared);
    });
  }
  for (const [side, seconds, spared] of edges(DAY)) {
    it(`a user sent a code ${side} 24 hours ago is ${spared ? "spared" : "pruned"}`, async () => {
      const id = await authUser(2 * DAY);
      await request(id, "sent", seconds);
      await prune();
      expect(await survives(id)).toBe(spared);
    });
  }
  for (const [side, seconds, spared] of edges(2 * MINUTE)) {
    it(`a user with a request in flight since ${side} 2 minutes is ${spared ? "spared" : "pruned"}`, async () => {
      const id = await authUser(2 * HOUR);
      await request(id, "pending", seconds);
      await prune();
      expect(await survives(id)).toBe(spared);
    });
  }
  for (const [side, seconds, kept] of edges(DAY)) {
    it(`Auth's audit log entries ${side} 24 hours are ${kept ? "kept" : "deleted"}`, async () => {
      const id = randomUUID();
      await pg`insert into auth.audit_log_entries (instance_id, id, payload, created_at)
        values ('00000000-0000-0000-0000-000000000000', ${id}::uuid, '{}'::json, ${await ago(seconds)})`;
      await prune();
      expect(await pg`select 1 from auth.audit_log_entries where id = ${id}::uuid`).toHaveLength(kept ? 1 : 0);
    });
  }
});
