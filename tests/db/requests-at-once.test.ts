// Requests for codes made at the same moment can't get past a limit together
// (organizer-sign-in, code review): begin_code's locks make them queue.
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { admin, freshLimits } from "../support/db";

const pg = admin();
const many = postgres(process.env.DATABASE_URL!, { prepare: false, max: 10, onnotice: () => {} });
afterAll(() => Promise.all([freshLimits(pg), pg.end(), many.end()]));
beforeEach(() => freshLimits(pg));

/** Ten requests at once, each holding its transaction open briefly after begin_code. */
const atOnce = (request: () => { email: Buffer; network: Buffer; hadAccount: boolean }) =>
  Promise.all(
    Array.from({ length: 10 }, () => {
      const r = request();
      return many.begin(async (tx) => {
        const [row] = await tx`select outcome from app.begin_code(${r.email}::bytea, ${r.network}::bytea, ${r.hadAccount}::boolean, null::uuid)`;
        await tx`select pg_sleep(0.02)`;
        return row?.outcome as string;
      });
    }),
  );
const past = (n: number, row: { network?: Buffer; hadAccount: boolean }) =>
  pg`insert into app.code_events (kind, network_key, email_key, had_account, created_at)
    select 'sent', coalesce(${row.network ?? null}::bytea, gen_random_bytes(32)), gen_random_bytes(32), ${row.hadAccount}::boolean,
      now() - interval '61 minutes' + make_interval(secs => i)
    from generate_series(1, ${n}::int) i`;

describe("requests for codes at the same time", () => {
  it("[accounts/limits-on-sign-in-codes#too-soon-for-another-code] send one code for one email", async () => {
    const email = randomBytes(32);
    const outcomes = await atOnce(() => ({ email, network: randomBytes(32), hadAccount: true }));
    expect(outcomes.filter((o) => o === "ok")).toHaveLength(1);
    expect(outcomes.filter((o) => o === "too_soon")).toHaveLength(9);
  });

  it("[accounts/limits-on-sign-in-codes#too-many-requests-from-one-network] let one through at 19 from a network", async () => {
    const network = randomBytes(32);
    await pg`insert into app.code_events (kind, network_key, email_key, had_account)
      select 'sent', ${network}::bytea, gen_random_bytes(32), true from generate_series(1, 19)`;
    const outcomes = await atOnce(() => ({ email: randomBytes(32), network, hadAccount: true }));
    expect(outcomes.filter((o) => o === "ok")).toHaveLength(1);
    expect(outcomes.filter((o) => o === "network")).toHaveLength(9);
  });

  it("[accounts/limits-on-sign-in-codes#daily-email-budget-used-up] let one through at 29 code emails today", async () => {
    await past(29, { hadAccount: true });
    const outcomes = await atOnce(() => ({ email: randomBytes(32), network: randomBytes(32), hadAccount: true }));
    expect(outcomes.filter((o) => o === "ok")).toHaveLength(1);
    expect(outcomes.filter((o) => o === "daily")).toHaveLength(9);
  });
});
