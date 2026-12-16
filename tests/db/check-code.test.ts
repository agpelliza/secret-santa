// Reading Auth's answers when checking a code, with a fake Auth (organizer-sign-in, task 4.4):
// fail closed, so a change in Auth can never lift the limits.
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import type { AuthAnswer } from "@/server/auth";
import { limitsKey } from "@/server/env";
import { keyedHash, randomSecret, sha256 } from "@/server/keys";
import { checkCode } from "@/server/sign-in/check-code";
import { admin, asApp, authSessionsOf, authUserWithSession, unique } from "../support/db";
import { answer, fakeAuth } from "../support/fake-auth";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([pg.end(), app.end()]));
const key = () => limitsKey()!;

/** A live code for a fresh email, asked for by one device; returns what checking needs. */
async function liveCode() {
  const email = `check-${unique()}@example.com`;
  const value = randomSecret();
  const network = `10.7.${unique()}`;
  await pg`insert into app.codes (email_key, auth_user_id, sent_at, tries_used, device_hash)
    values (${keyedHash(key(), email)}::bytea, ${randomUUID()}::uuid, now(), 0, ${sha256(value)}::bytea)`;
  const state = async () => {
    const [code] = await pg`select tries_used from app.codes where email_key = ${keyedHash(key(), email)}::bytea`;
    const [checks] = await pg`select count(*)::int as n from app.code_events where kind = 'failed_check' and network_key = ${keyedHash(key(), network)}::bytea`;
    return { tries: code?.tries_used as number, failedChecks: checks?.n as number };
  };
  return { signIn: { email, step: "code" as const, value }, network, state };
}

const check = (verify: () => AuthAnswer, live: Awaited<ReturnType<typeof liveCode>>, log: (m: string) => void = () => {}) =>
  checkCode("123456", live.signIn, live.network, { sql: app, auth: fakeAuth({ verifyCode: verify }).auth, key: key(), log });

describe("checking a code", () => {
  const cantCheck: [string, () => AuthAnswer][] = [
    ["a 5xx", () => answer(500, "unexpected_failure")],
    ["a 502 that isn't JSON", () => answer(502)],
    ["a 429", () => answer(429, "over_request_rate_limit")],
    ["no answer in time", () => ({ kind: "timeout" })],
    ["a network error", () => ({ kind: "network" })],
    ["Auth can't be reached", () => ({ kind: "unreached" })],
  ];
  for (const [what, verify] of cantCheck) {
    it(`[accounts/sign-in-with-the-code#code-can-t-be-checked] on ${what}`, async () => {
      const live = await liveCode();
      expect(await check(verify, live)).toEqual({ ok: false, error: "cant_check" });
      expect(await live.state()).toEqual({ tries: 0, failedChecks: 0 });
    });
  }

  it("[accounts/sign-in-with-the-code#unrecognized-answer-counts-as-a-wrong-try]", async () => {
    const live = await liveCode();
    const logged: string[] = [];
    const result = await check(() => answer(422, "some_new_error"), live, (m) => logged.push(m));
    expect(result).toEqual({ ok: false, error: "wrong", triesLeft: 4 });
    expect(await live.state()).toEqual({ tries: 1, failedChecks: 1 });
    expect(logged.join("\n")).toContain("some_new_error");
  });

  it("[accounts/limits-on-sign-in-codes#too-many-wrong-codes-from-one-network] leaves a correct code out of the network's failed checks", async () => {
    const live = await liveCode();
    const result = await check(() => ({ kind: "answer", status: 200, errorCode: null, body: { access_token: "t", user: { id: randomUUID() } } }), live);
    expect(result.ok).toBe(true);
    expect((await live.state()).failedChecks).toBe(0);
  });

  it("[accounts/sign-in-with-the-code#correct-code] ends Auth's own session in the database", async () => {
    const live = await liveCode();
    const authUser = await authUserWithSession(pg);
    const auth = fakeAuth({
      verifyCode: () => ({ kind: "answer", status: 200, errorCode: null, body: { access_token: "t", user: { id: authUser } } }),
    }).auth;
    const result = await checkCode("123456", live.signIn, live.network, { sql: app, auth, key: key(), log: () => {} });
    expect(result.ok).toBe(true);
    expect(await authSessionsOf(pg, authUser)).toBe(0);
  });

  it("counts Auth's usual wrong-code answer without logging it", async () => {
    const live = await liveCode();
    const logged: string[] = [];
    expect(await check(() => answer(403, "otp_expired"), live, (m) => logged.push(m))).toEqual({ ok: false, error: "wrong", triesLeft: 4 });
    expect(logged).toEqual([]);
  });
});
