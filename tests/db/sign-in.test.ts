// Creating the account on the first sign-in (organizer-sign-in, task 3.6).
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin, asApp, unique } from "../support/db";

const pg = admin();
const one = asApp();
const two = asApp();
afterAll(() => Promise.all([pg.end(), one.end(), two.end()]));

describe("sign_in", () => {
  it("[accounts/ask-for-a-sign-in-code#same-account-whatever-the-letter-case] gives two first sign-ins at once the same account", async () => {
    const user = randomUUID();
    const email = `twice-${unique()}@example.com`;
    const ids = await Promise.all(
      [one, two].map((sql) => sql.begin(async (tx) => {
        const [row] = await tx`select app.sign_in(${user}::uuid, ${email}) as id`;
        await tx`select pg_sleep(0.05)`;
        return row?.id as string;
      })),
    );
    expect(ids[0]).toBeTruthy();
    expect(ids[0]).toBe(ids[1]);
    const [count] = await pg`select count(*)::int as n from app.accounts where email = ${email}`;
    expect(count?.n).toBe(1);
  });
});
