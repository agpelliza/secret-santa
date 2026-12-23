// The daily cleanup's address, called as its handler: with no good secret, when a part fails,
// and what the app logs (data-retention, task 4.1). See the design, "The address and its trigger".
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { inDays, today } from "../support/dates";
import { admin, freshLimits, unique } from "../support/db";
import { newAccount, newGame, type Game } from "../support/db-game";
import { dueOn, fill, idsOf, tablesWith, unusedFor } from "../support/retention";

const session = randomBytes(32).toString("base64url");
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (name === "__Host-session" ? { value: session } : undefined), has: () => true }) }));
// Next.js keeps these for requests of its own, and here there is none.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const pg = admin();
const SECRET = randomBytes(32).toString("base64url");
let ana: string;
let unused: string;
let mine: Game;

const call = async (authorization?: string) => {
  const { GET } = await import("@/app/api/daily/route");
  return GET(new Request("http://localhost/api/daily", { headers: authorization === undefined ? {} : { authorization } }));
};
const withSecret = () => call(`Bearer ${SECRET}`);
const there = async (table: "games" | "accounts", id: string) => (await pg.unsafe(`select 1 from app.${table} where id = $1::uuid`, [id])).length === 1;

const lines: string[] = [];
beforeAll(async () => {
  ana = await newAccount(pg);
  await pg`insert into app.sessions (secret_hash, account_id) values (${createHash("sha256").update(session).digest()}::bytea, ${ana}::uuid)`;
});
beforeEach(async () => {
  vi.stubEnv("CRON_SECRET", SECRET);
  lines.length = 0;
  for (const level of ["log", "info", "warn", "error", "debug"] as const) vi.spyOn(console, level).mockImplementation((...all) => { lines.push(all.map(String).join(" ")); });
  await freshLimits(pg);
  // Whatever other tests left due goes first, so the counts are this test's own.
  await pg`select secret.clean_up_games(now()), secret.clean_up_accounts(now())`;
  mine = await newGame(pg, ana);
  await pg`update app.games set name = 'Juego Secreto' where id = ${mine.id}::uuid`;
  await dueOn(pg, mine.id, today());
  unused = await newAccount(pg);
  await unusedFor(pg, unused, 367);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await pg`delete from app.games where organizer_id = ${ana}::uuid`;
  await pg`delete from app.accounts where id = ${unused}::uuid`;
});
afterAll(async () => {
  await pg`delete from app.accounts where id = ${ana}::uuid`;
  await Promise.all([pg.end(), db().end()]);
});

it.each([
  ["none", undefined, SECRET], ["an empty one", "", ""], ["a short one", "x".repeat(31), "x".repeat(31)],
])("[data-retention/the-daily-cleanup#called-without-the-secret] while the app has %s set", async (_what, set, sent) => {
  vi.stubEnv("CRON_SECRET", set);
  for (const authorization of [undefined, "", "Bearer", "Bearer ", `Bearer ${sent}`, "Bearer undefined", "Bearer null"]) {
    expect((await call(authorization)).status, String(authorization)).toBe(401);
  }
  expect([await there("games", mine.id), await there("accounts", unused)]).toEqual([true, true]);
  expect(lines[0]).toMatch(/^daily: refused.*CRON_SECRET/);
});

it("[data-retention/the-daily-cleanup#one-part-fails]", async () => {
  await fill(pg, mine);
  const ids = await idsOf(pg, mine.id);
  const where = await tablesWith(pg, ids);
  // The last thing that goes with a drawn game can't be deleted.
  await pg.unsafe(`create function secret.daily_test_fail() returns trigger language plpgsql as $$ begin raise exception 'broken' using detail = old::text; end $$;
    create trigger daily_test_fail before delete on secret.pairs for each row execute function secret.daily_test_fail()`);
  try {
    const answer = await withSecret();
    expect([answer.status, await answer.text()]).toEqual([500, ""]);
  } finally {
    await pg.unsafe("drop function secret.daily_test_fail() cascade");
  }
  expect(await there("accounts", unused)).toBe(false);
  expect([await idsOf(pg, mine.id), await tablesWith(pg, ids)]).toEqual([ids, where]);
  expect(lines).toEqual(["daily: deleting games failed: P0001 broken", "daily: games deleted: failed, accounts deleted: 1"]);
  expect((await withSecret()).status).toBe(200);
  expect(await there("games", mine.id)).toBe(false);
});

it.each(["clean_up_accounts", "clean_up_sign_ins"])("answers that it failed, and does the rest, when %s fails", async (part) => {
  await pg.unsafe(`revoke execute on function app.${part}() from app`);
  try {
    expect((await withSecret()).status).toBe(500);
  } finally {
    await pg.unsafe(`grant execute on function app.${part}() to app`);
  }
  expect([await there("games", mine.id), await there("accounts", unused)]).toEqual([false, part === "clean_up_accounts"]);
});

it("[data-retention/nothing-remains-of-a-deleted-game#what-the-log-says]", async () => {
  const byHand = await newGame(pg, ana, false);
  await pg`update app.games set name = 'Otro Secreto', delivery_date = ${inDays(30)} where id = ${byHand.id}::uuid`;
  const [email] = await pg`update app.accounts set email = ${`secreto-${unique()}@example.com`} where id = ${unused}::uuid returning email, auth_user_id as "user"`;
  const { deleteForGood } = await import("@/app/games/actions");
  const form = new FormData();
  form.set("game", byHand.id);
  const hidden = [...(await idsOf(pg, mine.id)), ...(await idsOf(pg, byHand.id)), ana, unused, email!.email, email!.user, SECRET, session, "Secreto", "Juan", "Vale", "Pedro"];
  // It ends by opening My games, which Next.js does with an error of its own.
  await expect(deleteForGood({ failed: false }, form)).rejects.toMatchObject({ digest: expect.stringContaining("/games?deleted") });
  expect(await there("games", byHand.id)).toBe(false);
  expect(lines).toEqual([]);
  const answer = await withSecret();
  expect([answer.status, await answer.text(), answer.headers.get("cache-control")]).toEqual([200, "", "no-store"]);
  expect(lines).toEqual(["daily: games deleted: 1, accounts deleted: 1"]);

  // Nor when deleting by hand fails, with the row in the database's own words.
  const [again] = await pg`insert into app.games (id, organizer_id, name, delivery_date) values (${randomUUID()}::uuid, ${ana}::uuid, 'Juego Secreto', current_date) returning id`;
  form.set("game", again!.id);
  await pg.unsafe(`create function secret.daily_test_fail() returns trigger language plpgsql as $$ begin raise exception 'broken' using detail = old::text; end $$;
    create trigger daily_test_fail before delete on app.games for each row execute function secret.daily_test_fail()`);
  try {
    expect(await deleteForGood({ failed: false }, form)).toEqual({ failed: true });
  } finally {
    await pg.unsafe("drop function secret.daily_test_fail() cascade");
  }
  expect(lines.at(-1)).toBe("games: deleting a game failed: P0001 broken");
  for (const word of [...hidden, again!.id]) expect(lines.join("\n"), word).not.toContain(word);
});
