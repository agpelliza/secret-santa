// Tries are counted as they are made, so tries at the same time can't get past 5
// (organizer-sign-in, task 4.2).
import { createHash, randomBytes } from "node:crypto";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";
import { admin } from "../support/db";

const pg = admin();
const many = postgres(process.env.DATABASE_URL!, { prepare: false, max: 20, onnotice: () => {} });
afterAll(() => Promise.all([pg.end(), many.end()]));

const device = createHash("sha256").update("device").digest();

describe("take_try", () => {
  it("[accounts/sign-in-with-the-code#tries-sent-at-the-same-time]", async () => {
    const emailKey = randomBytes(32);
    await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash)
      values (${emailKey}::bytea, gen_random_uuid(), now(), 0, ${device}::bytea)`;
    // Ten connections, each holding its transaction open briefly after counting.
    const outcomes = await Promise.all(
      Array.from({ length: 10 }, () =>
        many.begin(async (tx) => {
          const [row] = await tx`select outcome from app.take_try(${emailKey}::bytea, ${randomBytes(32)}::bytea, ${device}::bytea)`;
          await tx`select pg_sleep(0.02)`;
          return row?.outcome as string;
        }),
      ),
    );
    expect(outcomes.filter((o) => o === "ok")).toHaveLength(5);
    expect(outcomes.filter((o) => o === "used_up")).toHaveLength(5);
    const [row] = await pg`select tries_used from app.codes where email_key = ${emailKey}::bytea`;
    expect(row?.tries_used).toBe(5);
  });
});

describe("a try given back or used up after a newer code was sent", () => {
  async function olderThenNewer() {
    const emailKey = randomBytes(32);
    await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash)
      values (${emailKey}::bytea, gen_random_uuid(), now() - interval '2 minutes', 0, ${device}::bytea)`;
    const [old] = await many`select * from app.take_try(${emailKey}::bytea, ${randomBytes(32)}::bytea, ${device}::bytea)`;
    // While Auth checks the older code, a newer one is sent and tried once.
    const [pending] = await pg`insert into app.code_events (kind, network_key, email_key, had_account)
      values ('pending', ${randomBytes(32)}::bytea, ${emailKey}::bytea, true) returning id`;
    await many`select app.code_sent(${pending!.id}::bigint, ${emailKey}::bytea, gen_random_uuid(), ${device}::bytea, false)`;
    await many`select * from app.take_try(${emailKey}::bytea, ${randomBytes(32)}::bytea, ${device}::bytea)`;
    const tries = async () => (await pg`select tries_used from app.codes where email_key = ${emailKey}::bytea`)[0]?.tries_used as number;
    return { emailKey, oldCheck: old!.check_id as string, tries };
  }

  it("[accounts/ask-for-a-sign-in-code#new-code-new-tries] giving the older code's try back leaves the newer code's tries alone", async () => {
    const { emailKey, oldCheck, tries } = await olderThenNewer();
    await many`select app.give_back_try(${emailKey}::bytea, ${oldCheck}::bigint)`;
    expect(await tries()).toBe(1);
  });

  it("[accounts/ask-for-a-sign-in-code#new-code-new-tries] using up the older code leaves the newer code alone", async () => {
    const { emailKey, oldCheck, tries } = await olderThenNewer();
    await many`select app.code_used_up(${emailKey}::bytea, ${oldCheck}::bigint)`;
    expect(await tries()).toBe(1);
  });
});

describe("a code's 10 minutes", () => {
  it("[accounts/sign-in-with-the-code#correct-code] can still be typed just before they end", async () => {
    const emailKey = randomBytes(32);
    await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash)
      values (${emailKey}::bytea, gen_random_uuid(), now() - interval '9 minutes 50 seconds', 0, ${device}::bytea)`;
    const [row] = await many`select outcome from app.take_try(${emailKey}::bytea, ${randomBytes(32)}::bytea, ${device}::bytea)`;
    expect(row?.outcome).toBe("ok");
  });
});

describe("failed checks for the network", () => {
  it("[accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network] counts checks with no code, an expired code or a used-up code", async () => {
    const network = randomBytes(32);
    const expired = randomBytes(32);
    const usedUp = randomBytes(32);
    await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash) values
      (${expired}::bytea, gen_random_uuid(), now() - interval '11 minutes', 0, ${device}::bytea),
      (${usedUp}::bytea, gen_random_uuid(), now(), 5, ${device}::bytea)`;
    const outcomes = [];
    for (const emailKey of [randomBytes(32), expired, usedUp]) {
      const [row] = await many`select outcome from app.take_try(${emailKey}::bytea, ${network}::bytea, ${device}::bytea)`;
      outcomes.push(row?.outcome);
    }
    expect(outcomes).toEqual(["none", "expired", "used_up"]);
    const [checks] = await pg`select count(*)::int as n from app.code_events where kind = 'failed_check' and network_key = ${network}::bytea`;
    expect(checks?.n).toBe(3);
  });
});

describe("failed checks for the network, at the same time", () => {
  it("[accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network] lets one check through at 29, however many arrive at once", async () => {
    const network = randomBytes(32);
    await pg`insert into app.code_events (kind, network_key)
      select 'failed_check', ${network}::bytea from generate_series(1, 29)`;
    const emails = Array.from({ length: 20 }, () => randomBytes(32));
    for (const emailKey of emails) {
      await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash)
        values (${emailKey}::bytea, gen_random_uuid(), now(), 0, ${device}::bytea)`;
    }
    const outcomes = await Promise.all(
      emails.map((emailKey) =>
        many.begin(async (tx) => {
          const [row] = await tx`select outcome from app.take_try(${emailKey}::bytea, ${network}::bytea, ${device}::bytea)`;
          await tx`select pg_sleep(0.02)`;
          return row?.outcome as string;
        }),
      ),
    );
    expect(outcomes.filter((o) => o === "ok")).toHaveLength(1);
    expect(outcomes.filter((o) => o === "network")).toHaveLength(19);
  });
});
