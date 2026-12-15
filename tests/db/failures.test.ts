// Failures on the app's side (organizer-sign-in, task 7.2), driving the real functions
// with the database failing at one step, and a fake Auth.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { SignIn } from "@/server/cookies";
import { limitsKey } from "@/server/env";
import { keyedHash, sha256 } from "@/server/keys";
import { checkCode } from "@/server/sign-in/check-code";
import { codeStepOpen } from "@/server/sign-in/code-step";
import { requestCode } from "@/server/sign-in/request-code";
import { admin, asApp, failingWhen, freshLimits, unique } from "../support/db";
import { answer, fakeAuth } from "../support/fake-auth";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([freshLimits(pg), pg.end(), app.end()]));
beforeEach(() => freshLimits(pg));
const key = () => limitsKey()!;
const quiet = () => {};

const events = async (email: string) =>
  (await pg`select kind from app.code_events where email_key = ${keyedHash(key(), email)}::bytea order by id`).map((e) => e.kind);
const tries = async (email: string) =>
  (await pg`select tries_used from app.codes where email_key = ${keyedHash(key(), email)}::bytea`)[0]?.tries_used;
const take = async (email: string, deviceValue: string, network = "10.5.0.1") =>
  (await app`select * from app.take_try(${keyedHash(key(), email)}::bytea, ${keyedHash(key(), network)}::bytea, ${sha256(deviceValue)}::bytea)`)[0];

/** An email with a live code, sent a minute ago, with some tries used. */
async function earlierCode(triesUsed = 0) {
  const email = `failure-${unique()}@example.com`;
  const sent = await requestCode(email, "10.5.0.1", { sql: app, auth: fakeAuth().auth, key: key(), log: quiet });
  if (!sent.ok) throw new Error("the earlier code wasn't sent");
  for (let i = 0; i < triesUsed; i++) await take(email, sent.deviceValue);
  await pg`update app.code_events set created_at = created_at - interval '61 seconds' where email_key = ${keyedHash(key(), email)}::bytea`;
  const signIn: SignIn = { email, step: "code", value: sent.deviceValue };
  return { email, signIn };
}

describe("asking for a code when the database fails", () => {
  it("[accounts/failures-on-the-app-s-side#failure-while-asking-for-a-code]", async () => {
    const { email, signIn } = await earlierCode(2);
    const { auth, calls } = fakeAuth();
    const result = await requestCode(email, "10.5.0.2", { sql: failingWhen(app, /begin_code/), auth, key: key(), log: quiet });

    expect(result).toEqual({ ok: false, error: "failed" });
    expect(calls.map((c) => c.name)).not.toContain("sendCode");
    expect(await events(email)).toEqual(["sent"]);
    expect(await pg`select 1 from app.code_events where network_key = ${keyedHash(key(), "10.5.0.2")}::bytea`).toHaveLength(0);
    // The earlier code still signs in, with the tries it had left.
    expect(await take(email, signIn.value!)).toMatchObject({ outcome: "ok", tries_used: 3 });
  });

  it("[accounts/failures-on-the-app-s-side#failure-that-can-t-be-undone]", async () => {
    const { email, signIn } = await earlierCode(1);
    const { auth, calls } = fakeAuth();
    const result = await requestCode(email, "10.5.0.1", { sql: failingWhen(app, /record_auth_user|undo_code/), auth, key: key(), log: quiet });

    expect(result).toEqual({ ok: false, error: "failed" });
    expect(calls.map((c) => c.name)).not.toContain("sendCode");
    expect(await events(email)).toEqual(["sent", "pending"]);
    expect(await take(email, signIn.value!)).toMatchObject({ outcome: "expired" });
  });

  it("undoes the request when the failure comes before sending and the undo works", async () => {
    const { email, signIn } = await earlierCode(1);
    const { auth, calls } = fakeAuth();
    const result = await requestCode(email, "10.5.0.1", { sql: failingWhen(app, /record_auth_user/), auth, key: key(), log: quiet });

    expect(result).toEqual({ ok: false, error: "failed" });
    expect(calls.map((c) => c.name)).not.toContain("sendCode");
    expect(await events(email)).toEqual(["sent"]);
    expect(await take(email, signIn.value!)).toMatchObject({ outcome: "ok", tries_used: 2 });
  });

  it("[accounts/failures-on-the-app-s-side#failure-after-the-code-was-sent]", async () => {
    const { email, signIn } = await earlierCode();
    const { auth, calls } = fakeAuth();
    const result = await requestCode(email, "10.5.0.1", { sql: failingWhen(app, /code_sent/), auth, key: key(), log: quiet });

    expect(result).toEqual({ ok: false, error: "failed" });
    expect(calls.map((c) => c.name)).toContain("sendCode");
    expect(await events(email)).toEqual(["sent", "pending"]);
    // Neither the emailed code nor the earlier one signs in: the device still has the
    // earlier sign-in value, and the row stays marked until a new code is sent.
    expect(await take(email, signIn.value!)).toMatchObject({ outcome: "expired" });
  });

  it("starts from no code when an earlier request never settled", async () => {
    const { email, signIn } = await earlierCode();
    await requestCode(email, "10.5.0.1", { sql: failingWhen(app, /code_sent/), auth: fakeAuth().auth, key: key(), log: quiet });
    await pg`update app.code_events set created_at = created_at - interval '61 seconds' where email_key = ${keyedHash(key(), email)}::bytea`;
    // The next request fails before sending and undoes itself: there is still no code.
    await requestCode(email, "10.5.0.1", { sql: failingWhen(app, /record_auth_user/), auth: fakeAuth().auth, key: key(), log: quiet });
    expect(await pg`select 1 from app.codes where email_key = ${keyedHash(key(), email)}::bytea`).toHaveLength(0);
    expect(await take(email, signIn.value!)).toMatchObject({ outcome: "none" });
  });
});

describe("checking a code when the database fails", () => {
  it("[accounts/failures-on-the-app-s-side#failure-while-checking-a-code]", async () => {
    const { email, signIn } = await earlierCode(1);
    const result = await checkCode("123456", signIn, "10.5.0.3", { sql: failingWhen(app, /take_try/), auth: fakeAuth().auth, key: key(), log: quiet });
    expect(result).toEqual({ ok: false, error: "failed" });
    expect(await tries(email)).toBe(1);
    expect((await checkCode("123456", signIn, "10.5.0.3", { sql: app, auth: fakeAuth().auth, key: key(), log: quiet })).ok).toBe(true);
  });

  it("[accounts/failures-on-the-app-s-side#failure-while-giving-a-try-back]", async () => {
    const { email, signIn } = await earlierCode(1);
    const auth = fakeAuth({ verifyCode: () => answer(500, "unexpected_failure") }).auth;
    const result = await checkCode("123456", signIn, "10.5.0.4", { sql: failingWhen(app, /give_back_try/), auth, key: key(), log: quiet });
    expect(result).toEqual({ ok: false, error: "failed" });
    expect(await tries(email)).toBe(2);
  });

  it("[accounts/failures-on-the-app-s-side#failure-after-the-code-was-accepted]", async () => {
    const { email, signIn } = await earlierCode();
    const { auth, calls } = fakeAuth({ verifyCode: () => ({ kind: "answer", status: 200, errorCode: null, body: { access_token: "accepted-token", user: { id: crypto.randomUUID() } } }) });
    const result = await checkCode("123456", signIn, "10.5.0.5", { sql: failingWhen(app, /start_session/), auth, key: key(), log: quiet });
    expect(result).toEqual({ ok: false, error: "accepted_failed" });
    expect(await pg`select 1 from app.accounts where email = ${email}`).toHaveLength(0);
    // The code is used up and Auth's session is ended, so typing it again is never counted
    // as a wrong try; the code step stays open for "Mandame otro código".
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(calls.find((c) => c.name === "logout")?.args).toEqual(["accepted-token"]);
    expect(await codeStepOpen(app, key(), signIn)).toBe(true);
    const again = await checkCode("123456", signIn, "10.5.0.5", { sql: app, auth: fakeAuth({ verifyCode: () => answer(403, "otp_expired") }).auth, key: key(), log: quiet });
    expect(again).toEqual({ ok: false, error: "used_up" });
  });
});
