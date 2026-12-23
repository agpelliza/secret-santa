// The games tables (create-game, task 1.2): what the database itself refuses, whatever
// the server's code does. See the design: "Tables" and "Direct SQL under row-level security".
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asAccount, asApp, unique } from "../support/db";

const pg = admin();
const app = asApp();
const ana = randomUUID();
const other = randomUUID();
let mine: string;
let theirs: string;

async function gameOf(account: string, organizer: string): Promise<string> {
  const [game] = await pg`insert into app.games (organizer_id, name, delivery_date) values (${account}::uuid, 'Navidad', current_date + 30) returning id`;
  await pg`insert into app.members (game_id, name, organizer) values (${game!.id}::uuid, ${organizer}, true)`;
  await pg`insert into app.members (game_id, name) values (${game!.id}::uuid, 'Juan')`;
  return game!.id as string;
}
const names = async (game: string) => (await pg`select name from app.members where game_id = ${game}::uuid order by position`).map((r) => r.name);

beforeAll(async () => {
  for (const id of [ana, other]) {
    await pg`insert into app.accounts (id, auth_user_id, email) values (${id}::uuid, ${randomUUID()}::uuid, ${`games-${unique()}@example.com`})`;
  }
});
beforeEach(async () => {
  await pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`;
  mine = await gameOf(ana, "Ana");
  theirs = await gameOf(other, "Otra");
});
afterAll(async () => {
  await pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`;
  await pg`delete from app.accounts where id in (${ana}::uuid, ${other}::uuid)`;
  await Promise.all([pg.end(), app.end()]);
});

describe("checks", () => {
  const game = (values: { name?: string; min?: number | null; max?: number | null }) =>
    pg`insert into app.games (organizer_id, name, delivery_date, budget_min, budget_max)
       values (${ana}::uuid, ${values.name ?? "Juego"}, current_date + 30, ${values.min ?? null}::int, ${values.max ?? null}::int)`;
  const member = (name: string, organizer = false, plays = true) =>
    pg`insert into app.members (game_id, name, organizer, plays) values (${mine}::uuid, ${name}, ${organizer}, ${plays})`;

  it("limits a game's name to between 1 and 60 characters", async () => {
    await game({ name: "ñ".repeat(60) });
    await expect(game({ name: "" })).rejects.toThrow(/check constraint/);
    await expect(game({ name: "ñ".repeat(61) })).rejects.toThrow(/check constraint/);
  });

  it("limits a person's name to between 1 and 40 characters", async () => {
    await member("ñ".repeat(40));
    await expect(member("")).rejects.toThrow(/check constraint/);
    await expect(member("n".repeat(41))).rejects.toThrow(/check constraint/);
  });

  it("limits each end of the budget, and keeps them in order", async () => {
    await game({ min: 1, max: 99_999_999 });
    await game({ min: 500, max: 500 });
    await game({ min: 500 });
    await game({ max: 500 });
    for (const bad of [{ min: 0 }, { max: 0 }, { min: 100_000_000 }, { max: 100_000_000 }, { min: 501, max: 500 }]) {
      await expect(game(bad), JSON.stringify(bad)).rejects.toThrow(/check constraint/);
    }
  });

  it("allows one organizer per game, and only an organizer who doesn't play", async () => {
    await expect(member("Otro", true)).rejects.toThrow(/unique constraint/);
    await expect(member("Vale", false, false)).rejects.toThrow(/check constraint/);
    await pg`update app.members set plays = false where game_id = ${mine}::uuid and organizer`;
  });

  it("refuses repeated names in a game, in any letter case, but not across games or accents", async () => {
    await member("JOSÉ");
    await expect(member("josé")).rejects.toThrow(/unique constraint/);
    await member("Jose");
    expect(await names(theirs)).toContain("Juan");
  });

  it("deletes a game's people with it, and keeps an account that has games", async () => {
    await expect(pg`delete from app.accounts where id = ${ana}::uuid`).rejects.toThrow(/foreign key/);
    await pg`delete from app.games where id = ${mine}::uuid`;
    expect(await names(mine)).toEqual([]);
  });
});

describe("the organizer, as `app`", () => {
  it("creates, reads and changes their own game and its people", async () => {
    const seen = await asAccount(app, ana, async (tx) => {
      const [created] = await tx`insert into app.games (organizer_id, name, delivery_date, budget_min) values (${ana}::uuid, 'Otro', current_date + 31, 100) returning id`;
      await tx`insert into app.members (game_id, name, organizer, plays) values (${created!.id}::uuid, 'Ana', true, false)`;
      await tx`insert into app.members (game_id, name) values (${created!.id}::uuid, 'Vale')`;
      await tx`update app.games set name = 'Nuevo', delivery_date = current_date + 32, budget_min = null, budget_max = 9 where id = ${created!.id}::uuid`;
      await tx`update app.members set name = 'Anita', plays = true where game_id = ${created!.id}::uuid and organizer`;
      await tx`delete from app.members where game_id = ${created!.id}::uuid and name = 'Vale'`;
      return tx`select g.name as game, m.name, m.plays from app.games g join app.members m on m.game_id = g.id where g.id = ${created!.id}::uuid`;
    });
    expect(seen).toEqual([{ game: "Nuevo", name: "Anita", plays: true }]);
  });

  it("deletes their own game, and nothing but Juan from it", async () => {
    const deleted = await asAccount(app, ana, (tx) => tx`delete from app.members where game_id = ${mine}::uuid returning name`);
    expect(deleted.map((r) => r.name)).toEqual(["Juan"]);
    expect(await names(mine)).toEqual(["Ana"]);
    expect(await asAccount(app, ana, (tx) => tx`delete from app.games returning id`)).toEqual([{ id: mine }]);
    expect(await names(theirs)).toEqual(["Otra", "Juan"]);
  });

  it("can't give a game away, move a person or change who organizes", async () => {
    for (const change of [
      `update app.games set organizer_id = '${other}'`,
      `update app.members set game_id = '${theirs}'`,
      `update app.members set organizer = not organizer`,
    ]) {
      await expect(asAccount(app, ana, (tx) => tx.unsafe(change)), change).rejects.toThrow(/permission denied/);
    }
  });
});

describe.each([["another account", other], ["nobody signed in", null]])("%s", (_who, asker) => {
  it("sees neither the game nor its people, and locks nothing", async () => {
    const seen = await asAccount(app, asker, async (tx) => [
      ...(await tx`select id from app.games where id = ${mine}::uuid`),
      ...(await tx`select id from app.members where game_id = ${mine}::uuid`),
      ...(await tx`select id from app.games where id = ${mine}::uuid for update`),
    ]);
    expect(seen).toEqual([]);
  });

  it("can't change the game or its people", async () => {
    const changed = await asAccount(app, asker, async (tx) => [
      ...(await tx`update app.games set name = 'Robado' where id = ${mine}::uuid returning id`),
      ...(await tx`update app.members set name = name || 'x' where game_id = ${mine}::uuid returning id`),
      ...(await tx`delete from app.members where game_id = ${mine}::uuid returning id`),
      ...(await tx`delete from app.games where id = ${mine}::uuid returning id`),
    ]);
    expect(changed).toEqual([]);
    expect(await names(mine)).toEqual(["Ana", "Juan"]);
  });

  it("can't add people to it, nor create a game for its organizer", async () => {
    await expect(asAccount(app, asker, (tx) => tx`insert into app.members (game_id, name) values (${mine}::uuid, 'Intruso')`)).rejects.toThrow(/row-level security/);
    await expect(
      asAccount(app, asker, (tx) => tx`insert into app.games (organizer_id, name, delivery_date) values (${ana}::uuid, 'Ajeno', current_date + 30)`),
    ).rejects.toThrow(/row-level security/);
  });
});
