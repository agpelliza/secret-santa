// Database functions that run at the same time never deadlock (organizer-sign-in, code
// review): they take locks in one order, and cleanups skip rows another one is deleting.
import { randomBytes, randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, freshLimits, unique } from "../support/db";

const pg = admin();
const many = postgres(process.env.DATABASE_URL!, { prepare: false, max: 12, onnotice: () => {} });
afterAll(() => Promise.all([freshLimits(pg), pg.end(), many.end()]));
beforeEach(() => freshLimits(pg));

const ROUNDS = 30;
const LONG = 60_000;
const errors = (results: PromiseSettledResult<unknown>[]) =>
  results.filter((r): r is PromiseRejectedResult => r.status === "rejected").map((r) => String(r.reason));

describe("functions at the same time", () => {
  it("[accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network] checks and requests from one network, with old rows to delete", { timeout: LONG }, async () => {
    const failures: string[] = [];
    for (let round = 0; round < ROUNDS; round++) {
      await pg`insert into app.code_events (kind, network_key, email_key, had_account, created_at)
        select 'sent', gen_random_bytes(32), gen_random_bytes(32), true, now() - interval '25 hours' from generate_series(1, 50)`;
      const network = randomBytes(32);
      const calls = [
        ...Array.from({ length: 3 }, () => many`select * from app.take_try(${randomBytes(32)}::bytea, ${network}::bytea, ${randomBytes(32)}::bytea)`),
        ...Array.from({ length: 3 }, () => many`select * from app.begin_code(${randomBytes(32)}::bytea, ${network}::bytea, true, null::uuid)`),
      ];
      failures.push(...errors(await Promise.allSettled(calls)));
    }
    expect(failures).toEqual([]);
  });

  it("[accounts/remember-the-device#unused-for-over-400-days] page views and sign-ins, with old sessions to delete", { timeout: LONG }, async () => {
    const accountId = randomUUID();
    await pg`insert into app.accounts (id, auth_user_id, email) values (${accountId}::uuid, ${randomUUID()}::uuid, ${`locks-${unique()}@example.com`})`;
    const failures: string[] = [];
    for (let round = 0; round < ROUNDS; round++) {
      await pg`insert into app.sessions (account_id, secret_hash, last_used_at)
        select ${accountId}::uuid, gen_random_bytes(32), now() - interval '401 days' from generate_series(1, 50)`;
      const live = await Promise.all(Array.from({ length: 4 }, async () => {
        const hash = randomBytes(32);
        await pg`insert into app.sessions (account_id, secret_hash, last_used_at) values (${accountId}::uuid, ${hash}::bytea, now() - interval '2 hours')`;
        return hash;
      }));
      const calls = [
        ...live.map((hash) => many`select app.session_account(${hash}::bytea)`),
        ...Array.from({ length: 2 }, () => many`select app.start_session(${accountId}::uuid, ${randomBytes(32)}::bytea)`),
      ];
      failures.push(...errors(await Promise.allSettled(calls)));
    }
    expect(failures).toEqual([]);
  });
});
