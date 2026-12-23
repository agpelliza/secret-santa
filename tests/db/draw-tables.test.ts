// Where a draw is kept (draw-and-reveal, task 1.3): what the server's own role may do with
// it, and what the tables themselves refuse. See the design, "The tables".
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asAccount, asApp } from "../support/db";
import { newAccount, newGame, type Game } from "../support/db-game";

const pg = admin();
const app = asApp();
let ana: string;
let other: string;
let mine: Game;
let theirs: Game;

beforeAll(async () => {
  [ana, other] = [await newAccount(pg), await newAccount(pg)];
});
beforeEach(async () => {
  await pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`;
  mine = await newGame(pg, ana);
  theirs = await newGame(pg, other, false);
});
afterAll(async () => {
  await pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`;
  await pg`delete from app.accounts where id in (${ana}::uuid, ${other}::uuid)`;
  await Promise.all([pg.end(), app.end()]);
});

const pair = (game: string, giver: string, recipient: string) =>
  pg`insert into secret.pairs (game_id, giver_id, recipient_id) values (${game}::uuid, ${giver}::uuid, ${recipient}::uuid)`;
const left = async (table: "pairs" | "seen", member: string) =>
  (await pg.unsafe(`select 1 from secret.${table} x where '${member}' in (${table === "pairs" ? "x.giver_id, x.recipient_id" : "x.member_id"})`)).length;

it("the server's own role can't use the secret schema, nor anything in it", async () => {
  await pair(mine.id, mine.juan, mine.vale);
  for (const statement of ["select 1 from secret.pairs", "delete from secret.pairs", "insert into secret.seen values (gen_random_uuid(), gen_random_uuid())", "select 1 from secret.seen"]) {
    await expect(asAccount(app, ana, (tx) => tx.unsafe(statement)), statement).rejects.toThrow(/permission denied/);
  }
  const [rights] = await pg`select has_schema_privilege('app', 'secret', 'usage') as uses, has_schema_privilege('app', 'secret', 'create') as creates`;
  expect(rights).toEqual({ uses: false, creates: false });
  const tables = await pg`select c.relname as name, c.relrowsecurity as closed,
      has_table_privilege('app', c.oid, 'select, insert, update, delete, truncate, references, trigger') as app
    from pg_class c where c.relnamespace = 'secret'::regnamespace and c.relkind = 'r' order by 1`;
  expect(tables).toEqual([{ name: "pairs", closed: true, app: false }, { name: "seen", closed: true, app: false }]);
  const functions = await pg`select p.proname as name from pg_proc p where p.pronamespace = 'secret'::regnamespace and
    (has_function_privilege('app', p.oid, 'execute') or exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x where x.grantee = 0))`;
  expect(functions).toEqual([]);
});

it("the server reads how a game's draw stands, for its own games, and can't write it", async () => {
  const read = (account: string) => asAccount(app, account, (tx) => tx`select g.drawn_at, g.own_list, g.stuck, g.named, m.left_out from app.games g join app.members m on m.game_id = g.id where g.id = ${mine.id}::uuid and m.organizer`);
  expect(await read(ana)).toEqual([{ drawn_at: null, own_list: false, stuck: false, named: null, left_out: false }]);
  expect(await read(other)).toHaveLength(0);
  for (const change of ["drawn_at = now()", "own_list = true", "stuck = true", "named = 1"]) {
    await expect(asAccount(app, ana, (tx) => tx.unsafe(`update app.games set ${change}`)), change).rejects.toThrow(/permission denied/);
  }
  await expect(asAccount(app, ana, (tx) => tx`update app.members set left_out = true`)).rejects.toThrow(/permission denied/);
  await expect(asAccount(app, ana, (tx) => tx`insert into app.members (game_id, name, left_out) values (${mine.id}::uuid, 'Luz', true)`)).rejects.toThrow(/permission denied/);
});

describe("a pair", () => {
  it("can't cross games, nor give or receive twice, nor give to oneself", async () => {
    await expect(pair(mine.id, mine.juan, theirs.vale)).rejects.toThrow(/foreign key/);
    await expect(pair(theirs.id, mine.juan, theirs.vale)).rejects.toThrow(/foreign key/);
    await expect(pair(mine.id, mine.juan, mine.juan)).rejects.toThrow(/check constraint/);
    await pair(mine.id, mine.juan, mine.vale);
    await expect(pair(mine.id, mine.juan, mine.pedro)).rejects.toThrow(/duplicate key/);
    await expect(pair(mine.id, mine.pedro, mine.vale)).rejects.toThrow(/duplicate key/);
    await pair(mine.id, mine.vale, mine.juan);
  });

  it("goes with either of its people, and with the game", async () => {
    await pair(mine.id, mine.juan, mine.vale);
    await pair(mine.id, mine.vale, mine.pedro);
    await pair(mine.id, mine.pedro, mine.juan);
    await pg`delete from app.members where id = ${mine.vale}::uuid`;
    expect([await left("pairs", mine.vale), await left("pairs", mine.pedro)]).toEqual([0, 1]);
    await pg`delete from app.games where id = ${mine.id}::uuid`;
    expect(await pg`select 1 from secret.pairs where game_id = ${mine.id}::uuid`).toHaveLength(0);
  });
});

it("that someone's was seen is kept once per link, and goes with the person", async () => {
  const link = randomUUID();
  const see = (id: string) => pg`insert into secret.seen (member_id, link_id) values (${mine.juan}::uuid, ${id}::uuid)`;
  await see(link);
  await expect(see(link)).rejects.toThrow(/duplicate key/);
  await see(randomUUID());
  expect(await left("seen", mine.juan)).toBe(2);
  await pg`delete from app.members where id = ${mine.juan}::uuid`;
  expect(await left("seen", mine.juan)).toBe(0);
});
