// Asking for a code with a fake Auth, against the local database as `app`.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { limitsKey } from "@/server/env";
import { keyedHash, sha256 } from "@/server/keys";
import type { AuthAnswer } from "@/server/auth";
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

describe("when creating the Auth user fails", () => {
  for (const [what, failure] of [
    ["a 5xx", () => answer(500, "unexpected_failure")],
    ["a 422", () => answer(422, "email_exists")],
    ["a 400 that isn't an invalid address", () => answer(400, "bad_json")],
    ["a 429", () => answer(429, "over_request_rate_limit")],
    ["no answer in time", () => ({ kind: "timeout" })],
    ["a network error", () => ({ kind: "network" })],
    ["Auth can't be reached", () => ({ kind: "unreached" })],
  ] as [string, () => AuthAnswer][]) {
    it(`[accounts/limits-on-sign-in-codes#email-can-t-be-sent] on ${what}: nothing sent, nothing counted`, async () => {
      const email = `no-user-${unique()}@example.com`;
      const network = `10.7.${unique()}`;
      const { auth, calls } = fakeAuth({ createUser: failure });
      expect(await requestCode(email, network, { sql: app, auth, key: key(), log: () => {} })).toEqual({ ok: false, error: "cant_send" });
      expect(calls.map((c) => c.name)).toEqual(["createUser"]);
      expect(await events(email)).toHaveLength(0);
      expect(await pg`select 1 from app.code_events where network_key = ${keyedHash(key(), network)}::bytea`).toHaveLength(0);
    });
  }

  it("logs it when removing the Auth user it created fails too, and leaves the user for pruning", async () => {
    const email = `undeleted-${unique()}@example.com`;
    const logged: string[] = [];
    const { auth } = fakeAuth({ sendCode: () => answer(500), deleteUser: () => ({ kind: "timeout" }) });
    expect(await requestCode(email, `10.7.${unique()}`, { sql: app, auth, key: key(), log: (m) => logged.push(m) })).toEqual({ ok: false, error: "cant_send" });
    expect(logged.some((m) => m.includes("removing an Auth user that got no code failed: timeout"))).toBe(true);
    expect(await events(email)).toHaveLength(0);
  });

  it("removes the Auth user it created when Auth can't be reached to send the code", async () => {
    const email = `unreached-new-${unique()}@example.com`;
    const userId = crypto.randomUUID();
    const { auth, calls } = fakeAuth({ createUser: () => ({ kind: "answer", status: 200, errorCode: null, body: { id: userId } }), sendCode: () => ({ kind: "unreached" }) });
    expect(await requestCode(email, `10.7.${unique()}`, { sql: app, auth, key: key(), log: () => {} })).toEqual({ ok: false, error: "cant_send" });
    expect(calls.find((c) => c.name === "deleteUser")?.args).toEqual([userId]);
    expect(await events(email)).toHaveLength(0);
  });
});

describe("a returning email whose Auth user is pruned meanwhile", () => {
  it("[accounts/ask-for-a-sign-in-code#valid-email] is given a new Auth user, so the code is sent", async () => {
    const email = `pruned-meanwhile-${unique()}@example.com`;
    const oldUser = crypto.randomUUID();
    await pg`insert into auth.users (instance_id, id, aud, role, email, created_at, updated_at)
      values ('00000000-0000-0000-0000-000000000000', ${oldUser}::uuid, 'authenticated', 'authenticated', ${email}, now() - interval '2 hours', now())`;
    const { auth, calls } = fakeAuth();
    // Another request holds the limits' lock and prunes while this one waits for it.
    const other = admin();
    let asking: ReturnType<typeof requestCode> | undefined;
    await other.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended('daily', 0))`;
      asking = requestCode(email, `10.7.${unique()}`, { sql: app, auth, key: key(), log: () => {} });
      for (let i = 0; i < 100; i++) {
        const [waiting] = await tx`select count(*)::int as n from pg_locks where locktype = 'advisory' and not granted`;
        if (waiting!.n > 0) break;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      await tx`delete from auth.users where id = ${oldUser}::uuid`;
    });
    await other.end();
    expect(await asking).toMatchObject({ ok: true });
    expect(calls.map((c) => c.name)).toEqual(["createUser", "sendCode"]);
  });
});

describe("when the email service fails or takes too long", () => {
  const deps = (sendCode: () => AuthAnswer) => ({ sql: app, auth: fakeAuth({ sendCode }).auth, key: key(), log: () => {} });
  const networkEvents = (network: string) =>
    pg`select kind from app.code_events where network_key = ${keyedHash(key(), network)}::bytea`;
  const codeRow = async (email: string) =>
    (await pg`select tries_used, sent_at, device_hash from app.codes where email_key = ${keyedHash(key(), email)}::bytea`)[0];
  const take = (email: string, deviceValue: string, network: string) =>
    app`select * from app.take_try(${keyedHash(key(), email)}::bytea, ${keyedHash(key(), network)}::bytea, ${sha256(deviceValue)}::bytea)`;
  const minuteLater = (email: string) =>
    pg`update app.code_events set created_at = created_at - interval '61 seconds' where email_key = ${keyedHash(key(), email)}::bytea`;

  for (const [what, failure] of [
    ["refuses (4xx)", () => answer(400, "email_address_invalid")],
    ["fails (5xx)", () => answer(500, "unexpected_failure")],
    ["is busy (429)", () => answer(429, "over_email_send_rate_limit")],
    ["can't be reached at all", () => ({ kind: "unreached" })],
  ] as [string, () => AuthAnswer][]) {
    it(`[accounts/limits-on-sign-in-codes#email-can-t-be-sent] when it ${what}, using up none of the limits`, async () => {
      const email = `not-sent-${unique()}@example.com`;
      const network = `10.6.${unique()}`;
      expect(await requestCode(email, network, deps(failure))).toEqual({ ok: false, error: "cant_send" });
      expect(await events(email)).toHaveLength(0);
      expect(await networkEvents(network)).toHaveLength(0);
      // Not "too soon": the failed request didn't count.
      expect((await requestCode(email, network, deps(() => answer(200)))).ok).toBe(true);
    });
  }

  it("[accounts/limits-on-sign-in-codes#sending-takes-too-long] counts the code as sent and says so", async () => {
    const email = `slow-${unique()}@example.com`;
    const network = `10.6.${unique()}`;
    const result = await requestCode(email, network, deps(() => ({ kind: "timeout" })));
    expect(result).toMatchObject({ ok: true, email, unsure: true });
    expect((await events(email)).map((e) => e.kind)).toEqual(["sent"]);
    expect((await networkEvents(network)).map((e) => e.kind)).toEqual(["sent"]);
    expect(await codeRow(email)).toMatchObject({ tries_used: 0 });
  });

  it("[accounts/limits-on-sign-in-codes#tries-after-a-send-that-took-too-long] carries the earlier code's tries over", async () => {
    const email = `slow-tries-${unique()}@example.com`;
    const network = `10.6.${unique()}`;
    const first = await requestCode(email, network, deps(() => answer(200)));
    if (!first.ok) throw new Error("the first code wasn't sent");
    for (let i = 0; i < 3; i++) await take(email, first.deviceValue, network);
    await minuteLater(email);

    const second = await requestCode(email, network, deps(() => ({ kind: "timeout" })));
    if (!second.ok) throw new Error("the slow code wasn't counted as sent");
    expect(await codeRow(email)).toMatchObject({ tries_used: 3 });
    // Whichever code is typed next has 2 tries left.
    const [next] = await take(email, second.deviceValue, network);
    expect(next).toMatchObject({ outcome: "ok", tries_used: 4 });
  });

  it("[accounts/limits-on-sign-in-codes#tries-after-a-send-that-took-too-long] keeps a used-up earlier code used up", async () => {
    const email = `slow-used-up-${unique()}@example.com`;
    const network = `10.6.${unique()}`;
    const first = await requestCode(email, network, deps(() => answer(200)));
    if (!first.ok) throw new Error("the first code wasn't sent");
    await pg`update app.codes set tries_used = 5 where email_key = ${keyedHash(key(), email)}::bytea`;
    await minuteLater(email);
    const second = await requestCode(email, network, deps(() => ({ kind: "timeout" })));
    if (!second.ok) throw new Error("the slow code wasn't counted as sent");
    // Auth may still hold the earlier code, so neither code gets more tries.
    expect(await codeRow(email)).toMatchObject({ tries_used: 5 });
    const [next] = await take(email, second.deviceValue, network);
    expect(next).toMatchObject({ outcome: "used_up" });
  });

  it("starts with 5 tries when the earlier code had expired", async () => {
    for (const [what, arrange] of [
      ["expired", (k: Buffer) => pg`update app.codes set sent_at = now() - interval '11 minutes', tries_used = 2 where email_key = ${k}::bytea`],
    ] as const) {
      const email = `slow-${what.replace(" ", "-")}-${unique()}@example.com`;
      const network = `10.6.${unique()}`;
      expect((await requestCode(email, network, deps(() => answer(200)))).ok).toBe(true);
      await arrange(keyedHash(key(), email));
      await minuteLater(email);
      expect((await requestCode(email, network, deps(() => ({ kind: "timeout" })))).ok).toBe(true);
      expect(await codeRow(email), what).toMatchObject({ tries_used: 0 });
    }
  });

  it("treats a network error while sending like no answer: it can't tell whether the code left", async () => {
    const email = `cut-${unique()}@example.com`;
    const result = await requestCode(email, `10.6.${unique()}`, deps(() => ({ kind: "network" })));
    expect(result).toMatchObject({ ok: true, unsure: true });
    expect((await events(email)).map((e) => e.kind)).toEqual(["sent"]);
  });
});
