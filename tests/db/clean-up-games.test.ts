// When games are deleted and what is left of them (data-retention, tasks 1.3 and 1.4). See
// the design: "When a game is deleted", "The cleanup" and "Lock order".
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { editGame } from "@/server/games";
import { inDays, today } from "../support/dates";
import { admin, asAccount, asApp } from "../support/db";
import { newGroup, upTo } from "../support/db-draw";
import { devices, newAccount, newGame, overtaken, type Game } from "../support/db-game";
import { dueOn, fill, idsOf, moment, slowed, tablesWith } from "../support/retention";

const pg = admin();
const app = asApp();
let ana: string;
let mine: Game;

const cleanUp = async () => (await app`select app.clean_up_games() as games`)[0]!.games as number;
const games = async () => (await pg`select id from app.games where organizer_id = ${ana}::uuid order by created_at`).map((row) => row.id as string);
const there = async () => (await games()).includes(mine.id);
const dates = async () => (await pg`select to_char(delete_on, 'YYYY-MM-DD') as due from app.games where id = ${mine.id}::uuid`)[0]!.due as string;

beforeAll(async () => {
  ana = await newAccount(pg);
});
beforeEach(async () => {
  await pg`delete from app.games where organizer_id = ${ana}::uuid`;
  mine = await newGame(pg, ana);
});
afterAll(async () => {
  await pg`delete from app.games where organizer_id = ${ana}::uuid`;
  await pg`delete from app.accounts where id = ${ana}::uuid`;
  await Promise.all([pg.end(), app.end(), db().end()]);
});

describe("a game's deletion date", () => {
  const set = (date: string, months: number) => pg`update app.games set delivery_date = ${date}, keep_months = ${months} where id = ${mine.id}::uuid`;

  it("[data-retention/delete-a-game-when-its-time-ends#a-shorter-month]", async () => {
    await set("2026-11-30", 3);
    expect(await dates()).toBe("2027-02-28");
    await set("2027-11-30", 3);
    expect(await dates()).toBe("2028-02-29");
  });

  it("is the same day of a later month, and a year after the delivery unless something else is chosen", async () => {
    const [same] = await pg`select keep_months, delete_on = (delivery_date + interval '1 year')::date as year from app.games where id = ${mine.id}::uuid`;
    expect(same).toEqual({ keep_months: 12, year: true });
    for (const [months, date] of [[1, "2027-01-24"], [3, "2027-03-24"], [6, "2027-06-24"], [12, "2027-12-24"], [24, "2028-12-24"]] as const) {
      await set("2026-12-24", months);
      expect(await dates(), String(months)).toBe(date);
    }
  });

  it("allows only the times that are offered, and nobody sets the date itself", async () => {
    for (const months of [0, 2, 13, 60]) await expect(set("2026-12-24", months), String(months)).rejects.toThrow(/check constraint/);
    await asAccount(app, ana, (tx) => tx`update app.games set keep_months = 3 where id = ${mine.id}::uuid`);
    await expect(asAccount(app, ana, (tx) => tx`update app.games set delete_on = current_date where id = ${mine.id}::uuid`)).rejects.toThrow(/can only be updated to DEFAULT/);
  });
});

describe("the cleanup of games", () => {
  it("[data-retention/delete-a-game-when-its-time-ends#the-day-comes] the day before nothing, that day the whole game", async () => {
    await fill(pg, mine);
    await dueOn(pg, mine.id, inDays(1));
    await cleanUp();
    expect(await there()).toBe(true);
    await dueOn(pg, mine.id, today());
    expect(await cleanUp()).toBe(1);
    expect(await there()).toBe(false);
  });

  it("[data-retention/delete-a-game-when-its-time-ends#a-game-that-was-never-drawn]", async () => {
    await dueOn(pg, mine.id, today());
    expect(await cleanUp()).toBe(1);
    expect(await there()).toBe(false);
  });

  it("[data-retention/delete-a-game-when-its-time-ends#today-in-buenos-aires]", async () => {
    await pg`update app.games set delivery_date = '2026-11-24', keep_months = 1 where id = ${mine.id}::uuid`;
    // Undone at the end, since this moment may come before or after the dates of other tests' games.
    const at = async (when: string) => {
      let deleted: number | undefined;
      await pg.begin(async (tx) => {
        await tx`delete from app.games where id <> ${mine.id}::uuid`;
        deleted = (await tx`select secret.clean_up_games(${when}::timestamptz) as games`)[0]!.games;
        throw new Error("undo");
      }).catch((error: Error) => { if (error.message !== "undo") throw error; });
      return deleted;
    };
    expect(await at("2026-12-24T01:30:00Z")).toBe(0);
    expect(await at("2026-12-24T02:59:59Z")).toBe(0);
    expect(await at("2026-12-24T03:00:00Z")).toBe(1);
  });

  it("[data-retention/delete-a-game-when-its-time-ends#moving-the-delivery-date]", async () => {
    await dueOn(pg, mine.id, inDays(1));
    const moved = { name: "Navidad", you: "Ana", date: inDays(30), from: "", to: "", plays: true, keep: "1" };
    expect(await editGame(ana, mine.id, moved, today())).toEqual({ ok: true });
    expect(await dates() > inDays(55)).toBe(true);
    // Two days later.
    await pg`update app.games set delivery_date = delivery_date - 2 where id = ${mine.id}::uuid`;
    await cleanUp();
    expect(await there()).toBe(true);
  });

  it("[data-retention/delete-a-game-when-its-time-ends#the-cleanup-missed-some-days]", async () => {
    await dueOn(pg, mine.id, inDays(-3));
    expect(await cleanUp()).toBe(1);
    expect(await there()).toBe(false);
  });

  it("[data-retention/delete-a-game-when-its-time-ends#only-the-games-whose-time-came]", async () => {
    const due = mine;
    mine = await newGame(pg, ana, false);
    await fill(pg, mine);
    const whole = async () => JSON.stringify(await Promise.all((await tablesWith(pg, await idsOf(pg, mine.id)))
      .map((table) => pg.unsafe(`select '${table}' as t, x::text as row from ${table} x where x::text like $1 order by 2`, [`%${mine.id}%`]))));
    const before = [await whole(), await idsOf(pg, mine.id)];
    await dueOn(pg, due.id, today());
    expect(await cleanUp()).toBe(1);
    expect(await games()).toEqual([mine.id]);
    expect([await whole(), await idsOf(pg, mine.id)]).toEqual(before);
  });

  it("[data-retention/nothing-remains-of-a-deleted-game#look-for-what-is-left]", async () => {
    const byHand = await newGame(pg, ana, false);
    for (const game of [mine, byHand]) {
      await fill(pg, game);
      await pg`insert into secret.seen (member_id, link_id) select member_id, id from app.links where member_id = ${game.vale}::uuid on conflict do nothing`;
    }
    const all = ["app.choices", "app.games", "app.links", "app.members", "app.profiles", "app.suggestions", "app.wishes", "secret.pairs", "secret.seen"];
    const [cleaned, deleted] = [await idsOf(pg, mine.id), await idsOf(pg, byHand.id)];
    expect(cleaned).toHaveLength(8);
    expect(await tablesWith(pg, cleaned)).toEqual(all);
    expect(await tablesWith(pg, deleted)).toEqual(all);
    await dueOn(pg, mine.id, today());
    await cleanUp();
    expect(await tablesWith(pg, cleaned)).toEqual([]);
    expect(await tablesWith(pg, deleted)).toEqual(all);
    await asAccount(app, ana, (tx) => tx`delete from app.games where id = ${byHand.id}::uuid`);
    expect(await tablesWith(pg, deleted)).toEqual([]);
    expect(await pg`select id from app.accounts where id = ${ana}::uuid`).toHaveLength(1);
  });

  it("deletes a full game, drawn and with everything in it, within a second", async () => {
    const crowd = await newGroup(pg, ana, 50);
    await pg`insert into app.profiles (member_id, about) select id, repeat('a', 500) from unnest(${crowd.people}::uuid[]) as p (id)`;
    await pg`insert into app.wishes (member_id, id, title) select id, gen_random_uuid(), 'Un libro' from unnest(${crowd.people}::uuid[]) as p (id), generate_series(1, 20)`;
    await pg`insert into app.choices (game_id, member_id, other_id, marked) select ${crowd.id}::uuid, a, b, false from unnest(${crowd.people}::uuid[]) as p (a), unnest(${crowd.people}::uuid[]) as q (b) where a <> b`;
    await pg`select app.draw(${crowd.id}::uuid, ${ana}::uuid, false)`;
    expect(await pg`select 1 from secret.pairs where game_id = ${crowd.id}::uuid`).toHaveLength(upTo(50).length);
    await dueOn(pg, crowd.id, today());
    const start = performance.now();
    expect(await cleanUp()).toBe(1);
    expect(performance.now() - start).toBeLessThan(1000);
    expect(await games()).toEqual([mine.id]);
  });

  it("is all that the app's role can do: it can't reach the function that takes a moment", async () => {
    await expect(app`select secret.clean_up_games(now() + interval '9 years')`).rejects.toThrow(/permission denied/);
    await expect(app`select secret.clean_up_accounts(now() + interval '9 years')`).rejects.toThrow(/permission denied/);
    expect(await there()).toBe(true);
  });
});

describe("at the same moment as a deletion", () => {
  it("[data-retention/the-daily-cleanup#changed-while-the-cleanup-runs]", async () => {
    // The change first: the cleanup waits, and then finds the game moved.
    await dueOn(pg, mine.id, today());
    expect(await overtaken(pg, mine.id, "clean_up_games", cleanUp, (tx) => tx`update app.games set delivery_date = ${inDays(30)} where id = ${mine.id}::uuid`)).toBe(0);
    expect(await idsOf(pg, mine.id)).toHaveLength(8);
    // The cleanup first: the change waits, and then finds no game.
    const moved = { name: "Navidad", you: "Ana", date: inDays(30), from: "", to: "", plays: true, keep: "1" };
    await dueOn(pg, mine.id, today());
    expect(await overtaken(pg, mine.id, "for update", () => editGame(ana, mine.id, moved, today()), (tx) => tx`delete from app.games where id = ${mine.id}::uuid`)).toBeNull();
    expect(await games()).toEqual([]);
  });

  it("[data-retention/the-daily-cleanup#seen-while-the-game-is-deleted]", async () => {
    const reveal = async () => (await app`select app.reveal(${mine.juan}::uuid, ${devices.juan}::bytea, null) as person`)[0]!.person as { name: string } | null;
    for (const remove of [cleanUp, () => asAccount(app, ana, (tx) => tx`delete from app.games where id = ${mine.id}::uuid`)]) {
      for (const first of ["reveal", "deletion"] as const) {
        await pg`delete from app.games where organizer_id = ${ana}::uuid`;
        mine = await newGame(pg, ana);
        await fill(pg, mine);
        await pg`delete from secret.seen where member_id = ${mine.juan}::uuid`;
        await dueOn(pg, mine.id, today());
        const [one, other] = first === "reveal" ? [reveal, remove] : [remove, reveal];
        const slow = first === "reveal" ? "before insert on secret.seen" : "before delete on app.links";
        const [a, b] = await slowed(pg, slow, async () => {
          const started = one();
          started.catch(() => {});
          await moment();
          return Promise.all([started, other()]);
        });
        expect(first === "reveal" ? (a as { name: string }).name : b, first).toBe(first === "reveal" ? "Vale" : null);
        expect(await games()).toEqual([]);
      }
    }
  });
});
