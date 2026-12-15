// Asking for a code with a fake Auth, against the local database as `app`.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { limitsKey } from "@/server/env";
import { keyedHash, sha256 } from "@/server/keys";
import { requestCode } from "@/server/sign-in/request-code";
import { admin, asApp, freshLimits, unique } from "../support/db";
import { answer, fakeAuth } from "../support/fake-auth";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([pg.end(), app.end()]));
beforeEach(() => freshLimits(pg));

const key = () => limitsKey()!;
const events = async (email: string) =>
  pg`select kind from app.code_events where email_key = ${keyedHash(key(), email)}::bytea`;

describe("asking for a code", () => {
  it("[accounts/ask-for-a-sign-in-code#address-the-sign-in-service-rejects]", async () => {
    const email = `ana-${unique()}@ejemplo..com`;
    const { auth, calls } = fakeAuth({ createUser: () => answer(400, "validation_failed") });
    const result = await requestCode(email, `10.9.${unique()}`, { sql: app, auth, key: key(), log: () => {} });

    expect(result).toEqual({ ok: false, error: "incomplete" });
    expect(calls.map((c) => c.name)).toEqual(["createUser"]);
    expect(await events(email)).toHaveLength(0);
  });
});

describe("a code that can't be sent", () => {
  const take = (email: string, deviceValue: string) =>
    app`select * from app.take_try(${keyedHash(key(), email)}::bytea, ${keyedHash(key(), "10.8.0.1")}::bytea, ${sha256(deviceValue)}::bytea)`;
  const codeRow = async (email: string) =>
    (await pg`select tries_used, sent_at, device_hash from app.codes where email_key = ${keyedHash(key(), email)}::bytea`)[0];

  it("[accounts/ask-for-a-sign-in-code#another-code-can-t-be-sent] keeps the earlier code and its tries", async () => {
    const email = `cant-send-${unique()}@example.com`;
    const first = await requestCode(email, "10.8.0.1", { sql: app, auth: fakeAuth().auth, key: key(), log: () => {} });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    for (let i = 0; i < 3; i++) await take(email, first.deviceValue);
    // Past the one-a-minute limit, as if a minute had passed.
    await pg`update app.code_events set created_at = created_at - interval '61 seconds' where email_key = ${keyedHash(key(), email)}::bytea`;
    const before = await codeRow(email);

    const { auth } = fakeAuth({ sendCode: () => answer(500, "unexpected_failure") });
    const again = await requestCode(email, "10.8.0.1", { sql: app, auth, key: key(), log: () => {} });

    expect(again).toEqual({ ok: false, error: "cant_send" });
    expect(await codeRow(email)).toEqual(before);
    expect(before?.tries_used).toBe(3);
    expect((await events(email)).map((e) => e.kind)).toEqual(["sent"]);
  });

  it("removes the Auth user it created for a new email when the first code can't be sent", async () => {
    const email = `cant-send-new-${unique()}@example.com`;
    const userId = crypto.randomUUID();
    const { auth, calls } = fakeAuth({ createUser: () => ({ kind: "answer", status: 200, errorCode: null, body: { id: userId } }), sendCode: () => answer(500) });
    const result = await requestCode(email, "10.8.0.2", { sql: app, auth, key: key(), log: () => {} });

    expect(result).toEqual({ ok: false, error: "cant_send" });
    expect(calls.find((c) => c.name === "deleteUser")?.args).toEqual([userId]);
    expect(await codeRow(email)).toBeUndefined();
    expect(await events(email)).toHaveLength(0);
  });
});
