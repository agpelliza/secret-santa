// A code is accepted only on the device that asked for it (organizer-sign-in, task 3.4).
import { createHash, randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { admin, asApp } from "../support/db";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([pg.end(), app.end()]));

const hash = (b: Buffer) => createHash("sha256").update(b).digest();

describe("take_try on another device", () => {
  it("[accounts/ask-for-a-sign-in-code#another-device-asked-later] spends no try and counts a failed check", async () => {
    const emailKey = randomBytes(32);
    const networkKey = randomBytes(32);
    await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash)
      values (${emailKey}::bytea, gen_random_uuid(), now(), 0, ${hash(Buffer.from("asking device"))}::bytea)`;

    const [taken] = await app`select * from app.take_try(${emailKey}::bytea, ${networkKey}::bytea, ${hash(Buffer.from("another device"))}::bytea)`;
    expect(taken?.outcome).toBe("other_device");

    const [row] = await pg`select tries_used from app.codes where email_key = ${emailKey}::bytea`;
    expect(row?.tries_used).toBe(0);
    const [checks] = await pg`select count(*)::int as n from app.code_events where network_key = ${networkKey}::bytea and kind = 'failed_check'`;
    expect(checks?.n).toBe(1);
  });
});
