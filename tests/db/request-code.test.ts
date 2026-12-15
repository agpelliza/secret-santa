// Asking for a code with a fake Auth, against the local database as `app`.
import { afterAll, describe, expect, it } from "vitest";
import { limitsKey } from "@/server/env";
import { keyedHash } from "@/server/keys";
import { requestCode } from "@/server/sign-in/request-code";
import { admin, asApp, unique } from "../support/db";
import { answer, fakeAuth } from "../support/fake-auth";

const pg = admin();
const app = asApp();
afterAll(() => Promise.all([pg.end(), app.end()]));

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
