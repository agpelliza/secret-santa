// When unused accounts and old sign-in data are deleted (data-retention, task 1.5). See the
// design: "The cleanup", "Lock order" and "When an account was last used".
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { inDays, today } from "../support/dates";
import { admin, asAccount, asApp, authUser, freshLimits, unique } from "../support/db";
import { devices, newGame } from "../support/db-game";
import { moment, slowed, tablesWith, unusedFor } from "../support/retention";

const pg = admin();
const app = asApp();
const made: string[] = [];
type Account = { id: string; user: string; email: string; device: Buffer };

/** An account as signing in leaves it: a user in Auth, and one signed-in device. */
async function newAccount(): Promise<Account> {
  const [id, user, email, device] = [randomUUID(), randomUUID(), `retention-${unique()}@example.com`, randomBytes(32)];
  await authUser(pg, { id: user, email });
  await pg`insert into app.accounts (id, auth_user_id, email) values (${id}::uuid, ${user}::uuid, ${email})`;
  await pg`insert into app.sessions (account_id, secret_hash) values (${id}::uuid, ${device}::bytea)`;
  made.push(id);
  return { id, user, email, device };
}

const cleanUp = async () => (await app`select app.clean_up_accounts() as accounts`)[0]!.accounts as number;
const there = async ({ id }: Account) => (await pg`select 1 from app.accounts where id = ${id}::uuid`).length === 1;
const inAuth = async (user: string) => (await pg`select 1 from auth.users where id = ${user}::uuid`).length === 1;
const visit = async ({ device }: Account) => (await app`select app.session_account(${device}::bytea) as id`)[0]!.id as string | null;
const lastUsed = async ({ id }: Account) => (await pg`select to_char(last_used_on, 'YYYY-MM-DD') as date from app.accounts where id = ${id}::uuid`)[0]!.date as string;

let ana: Account;
beforeEach(async () => {
  await freshLimits(pg);
  // The cleanup counts every account, so those of earlier tests are in use.
  await pg`update app.accounts set last_used_on = ${today()} where id = any(${made}::uuid[])`;
  ana = await newAccount();
});
afterAll(async () => {
  await freshLimits(pg);
  await pg`delete from app.games where organizer_id = any(${made}::uuid[])`;
  await pg`delete from auth.users where id in (select auth_user_id from app.accounts where id = any(${made}::uuid[]))`;
  await pg`delete from app.accounts where id = any(${made}::uuid[])`;
  await Promise.all([pg.end(), app.end()]);
});

describe("the cleanup of accounts", () => {
  it("[data-retention/delete-unused-accounts#a-year-without-use] the email is nowhere, and the device is signed out", async () => {
    await unusedFor(pg, ana.id, 367);
    expect(await tablesWith(pg, [ana.email, ana.id])).toEqual(["app.accounts", "app.sessions"]);
    expect(await cleanUp()).toBe(1);
    expect(await tablesWith(pg, [ana.email, ana.id, ana.user])).toEqual([]);
    expect(await inAuth(ana.user)).toBe(false);
    expect(await pg`select 1 from auth.users where email = ${ana.email}`).toHaveLength(0);
    expect(await visit(ana)).toBeNull();
  });

  it("[data-retention/delete-unused-accounts#used-within-the-year]", async () => {
    await unusedFor(pg, ana.id, 364);
    await pg`delete from app.sessions where account_id = ${ana.id}::uuid`;
    expect(await cleanUp()).toBe(0);
    expect([await there(ana), await inAuth(ana.user)]).toEqual([true, true]);
  });

  it("goes once more than a year passed, by the date in Buenos Aires", async () => {
    // The years of 365 and 366 days, each at 22:00 in Buenos Aires, when it is already the next day in UTC.
    for (const [used, year, after] of [["2025-06-10", "2026-06-11", "2026-06-12"], ["2027-06-10", "2028-06-11", "2028-06-12"]] as const) {
      const gone = async (day: string) => {
        await pg`update app.accounts set last_used_on = ${used} where id = ${ana.id}::uuid`;
        let there = true;
        // The other accounts of this database stay: this is undone.
        await pg.begin(async (tx) => {
          await tx`select secret.clean_up_accounts(${`${day}T01:00:00Z`}::timestamptz)`;
          there = (await tx`select 1 from app.accounts where id = ${ana.id}::uuid`).length === 1;
          throw new Error("undo");
        }).catch((error: Error) => { if (error.message !== "undo") throw error; });
        return !there;
      };
      expect([await gone(year), await gone(after)], used).toEqual([false, true]);
    }
  });

  it("[data-retention/delete-unused-accounts#only-a-participant-s-page]", async () => {
    const vale = await newAccount();
    const game = await newGame(pg, vale.id);
    await unusedFor(pg, ana.id, 367);
    const page = async () => (await app`select app.participant_game(${game.juan}::uuid, ${devices.juan}::bytea) as game`)[0]!.game;
    expect(await page()).not.toBeNull();
    expect(await cleanUp()).toBe(1);
    expect(await there(ana)).toBe(false);
    expect(await page()).not.toBeNull();
  });

  it("[data-retention/delete-unused-accounts#a-code-on-its-way]", async () => {
    await unusedFor(pg, ana.id, 730);
    const event = (kind: string, minutes: number) => pg`insert into app.code_events (kind, network_key, email_key, auth_user_id, had_account, created_at)
      values (${kind}, ${randomBytes(32)}::bytea, ${randomBytes(32)}::bytea, ${ana.user}::uuid, true, now() - make_interval(mins => ${minutes}::int))`;
    for (const [kind, minutes] of [["sent", 0], ["sent", 23 * 60], ["pending", 1]] as const) {
      await freshLimits(pg);
      await event(kind, minutes);
      expect(await cleanUp(), `${kind} ${minutes}`).toBe(0);
    }
    // The code is right, and signs in to the same account.
    const [same] = await app`select app.sign_in(${ana.user}::uuid, ${ana.email}) as id`;
    expect(same!.id).toBe(ana.id);
    await freshLimits(pg);
    await event("sent", 25 * 60);
    await event("pending", 3);
    expect(await cleanUp()).toBe(1);
  });

  it("[data-retention/delete-unused-accounts#an-account-with-a-game]", async () => {
    const game = await newGame(pg, ana.id);
    await unusedFor(pg, ana.id, 730);
    expect(await cleanUp()).toBe(0);
    expect(await there(ana)).toBe(true);
    expect(await pg`select 1 from app.games where id = ${game.id}::uuid`).toHaveLength(1);
  });

});

describe("when an account was last used", () => {
  it("moves on when its device visits or somebody signs in, and is a date with no time", async () => {
    await unusedFor(pg, ana.id, 300);
    expect(await visit(ana)).toBe(ana.id);
    expect(await lastUsed(ana)).toBe(today());
    await unusedFor(pg, ana.id, 300);
    await app`select app.start_session(${ana.id}::uuid, ${randomBytes(32)}::bytea)`;
    expect(await lastUsed(ana)).toBe(today());
    const [column] = await pg`select data_type from information_schema.columns where table_schema = 'app' and table_name = 'accounts' and column_name = 'last_used_on'`;
    expect(column!.data_type).toBe("date");
  });

  it("isn't moved by a device whose time has passed, nor by one that isn't signed in", async () => {
    await unusedFor(pg, ana.id, 401);
    await pg`update app.sessions set last_used_at = now() - interval '401 days' where account_id = ${ana.id}::uuid`;
    expect(await visit(ana)).toBeNull();
    expect(await visit({ ...ana, device: randomBytes(32) })).toBeNull();
    expect(await lastUsed(ana)).toBe(inDays(-401));
  });
});

describe("at the same moment as the cleanup", () => {
  it("an account that creates a game is kept", async () => {
    await unusedFor(pg, ana.id, 730);
    await pg.begin(async (tx) => {
      await tx`insert into app.games (organizer_id, name, delivery_date) values (${ana.id}::uuid, 'Navidad', ${inDays(30)})`;
      expect(await cleanUp()).toBe(0);
    });
    expect(await there(ana)).toBe(true);
  });

  it.each(["visit", "cleanup"] as const)("a visit and the deletion of its account never block each other: %s first", async (first) => {
    await unusedFor(pg, ana.id, 367);
    await pg`update app.sessions set last_used_at = now() - interval '367 days' where account_id = ${ana.id}::uuid`;
    const slow = first === "visit" ? "before update on app.sessions" : "before delete on app.sessions";
    const [came, deleted] = await slowed(pg, slow, async () => {
      const [one, other] = first === "visit" ? [visit(ana), moment().then(cleanUp)] : [moment().then(() => visit(ana)), cleanUp()];
      return Promise.all([one, other]);
    });
    expect([came, deleted, await there(ana)]).toEqual(first === "visit" ? [ana.id, 0, true] : [null, 1, false]);
  });

  it("signing in and the deletion of its account never block each other", async () => {
    await unusedFor(pg, ana.id, 367);
    // An old device, which signing in deletes.
    await pg`insert into app.sessions (account_id, secret_hash, last_used_at) values (${ana.id}::uuid, ${randomBytes(32)}::bytea, now() - interval '401 days')`;
    const device = randomBytes(32);
    const [, deleted] = await slowed(pg, "before delete on app.sessions", () =>
      Promise.all([app`select app.start_session(${ana.id}::uuid, ${device}::bytea)`, moment().then(cleanUp)]));
    expect([deleted, await visit({ ...ana, device })]).toEqual([0, ana.id]);
  });

  it("the app's role can't delete an account by itself", async () => {
    await expect(asAccount(app, ana.id, (tx) => tx`delete from app.accounts where id = ${ana.id}::uuid`)).rejects.toThrow(/permission denied/);
  });
});

describe("the cleanup of sign-in data", () => {
  it("[data-retention/the-daily-cleanup#old-sign-in-data]", async () => {
    const [old, recent] = [await authUser(pg, { secondsAgo: 25 * 3600 }), await authUser(pg)];
    const key = { old: randomBytes(32), recent: randomBytes(32) };
    for (const [which, hours] of [["old", 25], ["recent", 1]] as const) {
      await pg`insert into app.code_events (kind, network_key, email_key, auth_user_id, had_account, created_at)
        values ('sent', ${key[which]}::bytea, ${key[which]}::bytea, ${which === "old" ? old : recent}::uuid, false, now() - make_interval(hours => ${hours}::int))`;
      await pg`insert into app.codes (email_key, auth_user_id, sent_at, updated_at)
        values (${key[which]}::bytea, ${which === "old" ? old : recent}::uuid, now() - make_interval(hours => ${hours}::int), now() - make_interval(hours => ${hours}::int))`;
    }
    const oldDevice = randomBytes(32);
    await pg`insert into app.sessions (account_id, secret_hash, last_used_at) values (${ana.id}::uuid, ${oldDevice}::bytea, now() - interval '401 days')`;
    const left = async (which: "old" | "recent") => [
      (await pg`select 1 from app.code_events where email_key = ${key[which]}::bytea`).length,
      (await pg`select 1 from app.codes where email_key = ${key[which]}::bytea`).length,
      Number(await inAuth(which === "old" ? old : recent)),
      (await pg`select 1 from app.sessions where secret_hash = ${which === "old" ? oldDevice : ana.device}::bytea`).length,
    ];
    expect(await left("old")).toEqual([1, 1, 1, 1]);
    await app`select app.clean_up_sign_ins()`;
    expect(await left("old")).toEqual([0, 0, 0, 0]);
    expect(await left("recent")).toEqual([1, 1, 1, 1]);
    await pg`delete from auth.users where id = ${recent}::uuid`;
    await pg`delete from app.codes where email_key = ${key.recent}::bytea`;
  });
});
