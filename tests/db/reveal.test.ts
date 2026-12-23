// Seeing who one gives to (draw-and-reveal, task 1.5): who gets an answer, and what a
// participant's page is told about the draw. See the design, "The functions".
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asApp } from "../support/db";
import { devices, newAccount, newGame, plays, renew, type Game } from "../support/db-game";

const pg = admin();
const app = asApp();
let ana: string;
let other: string;
let mine: Game;
type Proof = { device?: Buffer; account?: string };

const reveal = async (member: string, { device, account }: Proof) =>
  (await app`select app.reveal(${member}::uuid, ${device ?? null}::bytea, ${account ?? null}::uuid) as person`)[0]!.person as { id: string; name: string } | null;
/** What a participant's page is told about the draw. */
const told = async (member: string, device: Buffer) => {
  const { drawn, ownList, seen } = (await app`select app.participant_game(${member}::uuid, ${device}::bytea) as game`)[0]!.game;
  return { drawn, ownList, seen };
};
/** Ana gives to Juan, Juan to Vale, Vale to Pedro and Pedro to Ana. */
async function drawn(game: Game, ownList = false) {
  const ring = [game.ana, game.juan, game.vale, game.pedro];
  await pg`insert into secret.pairs (game_id, giver_id, recipient_id)
    select ${game.id}::uuid, giver, recipient from unnest(${ring}::uuid[], ${[...ring.slice(1), ring[0]!]}::uuid[]) as pair (giver, recipient)`;
  await pg`update app.games set drawn_at = now(), own_list = ${ownList} where id = ${game.id}::uuid`;
}
const seen = async () => (await pg`select m.name from secret.seen s join app.members m on m.id = s.member_id where m.game_id = ${mine.id}::uuid order by m.name`).map((row) => row.name);

beforeAll(async () => {
  [ana, other] = [await newAccount(pg), await newAccount(pg)];
});
beforeEach(async () => {
  await pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`;
  mine = await newGame(pg, ana);
  await newGame(pg, other, false);
});
afterAll(async () => {
  await pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`;
  await pg`delete from app.accounts where id in (${ana}::uuid, ${other}::uuid)`;
  await Promise.all([pg.end(), app.end()]);
});

describe("who one gives to", () => {
  it("is for the giver's own device, or the organizing account about the organizer", async () => {
    await drawn(mine);
    expect(await reveal(mine.juan, { device: devices.juan })).toEqual({ id: mine.vale, name: "Vale" });
    expect(await reveal(mine.ana, { account: ana })).toEqual({ id: mine.juan, name: "Juan" });
    expect(await seen()).toEqual(["Juan"]);
    const others: [string, string, Proof][] = [
      ["the recipient", mine.juan, { device: devices.vale }], ["an unknown device", mine.juan, { device: devices.nobody }], ["no proof", mine.juan, {}],
      ["the organizer", mine.juan, { account: ana }], ["another account", mine.juan, { account: other }], ["a device and an account", mine.juan, { device: devices.vale, account: ana }],
      ["a player, the organizer's", mine.ana, { device: devices.juan }], ["another account, the organizer's", mine.ana, { account: other }], ["no proof, the organizer's", mine.ana, {}],
      ["the organizer, before Vale looks", mine.vale, { account: ana }],
    ];
    for (const [who, member, proof] of others) expect(await reveal(member, proof), who).toBeNull();
    expect(await seen()).toEqual(["Juan"]);
  });

  it("is nothing before the draw, nor for an organizer who doesn't play", async () => {
    expect(await reveal(mine.juan, { device: devices.juan })).toBeNull();
    expect(await reveal(mine.ana, { account: ana })).toBeNull();
    await plays(pg, mine.ana, false);
    await pg`insert into secret.pairs (game_id, giver_id, recipient_id) values (${mine.id}::uuid, ${mine.juan}::uuid, ${mine.vale}::uuid), (${mine.id}::uuid, ${mine.vale}::uuid, ${mine.juan}::uuid)`;
    await pg`update app.games set drawn_at = now() where id = ${mine.id}::uuid`;
    expect(await reveal(mine.ana, { account: ana })).toBeNull();
    expect(await seen()).toEqual([]);
  });

  it("isn't answered, nor noted against the new link, when a new link comes first", async () => {
    await drawn(mine);
    let answer!: Promise<unknown>;
    await pg.begin(async (tx) => {
      await tx`delete from app.links where member_id = ${mine.juan}::uuid`;
      await tx`insert into app.links (member_id, renewed, device_hash) values (${mine.juan}::uuid, true, ${devices.nobody}::bytea)`;
      answer = reveal(mine.juan, { device: devices.juan });
      await new Promise((resolve) => setTimeout(resolve, 300));
    });
    expect(await answer).toBeNull();
    expect(await seen()).toEqual([]);
  });
});

describe("what a participant's page is told", () => {
  it("is whether the game is drawn, and whether with the organizer's list", async () => {
    expect(await told(mine.juan, devices.juan)).toEqual({ drawn: false, ownList: false, seen: 0 });
    await drawn(mine);
    expect(await told(mine.juan, devices.juan)).toEqual({ drawn: true, ownList: false, seen: 0 });
    await pg`update app.games set own_list = true where id = ${mine.id}::uuid`;
    expect(await told(mine.juan, devices.juan)).toEqual({ drawn: true, ownList: true, seen: 0 });
  });

  it("never holds the list, nor that a draw couldn't be made", async () => {
    await drawn(mine);
    const page = async () => JSON.stringify((await app`select app.participant_game(${mine.juan}::uuid, ${devices.juan}::bytea) as game`)[0]!.game);
    const before = await page();
    await pg`insert into app.suggestions (game_id, one_id, other_id) values (${mine.id}::uuid, ${mine.vale}::uuid, ${mine.pedro}::uuid)`;
    await pg`update app.games set stuck = true, named = 1 where id = ${mine.id}::uuid`;
    await pg`update app.members set left_out = true where id = ${mine.vale}::uuid`;
    expect(await page()).toEqual(before);
  });

  it("counts the earlier links it was seen with, never the present one", async () => {
    await drawn(mine);
    const look = (device: Buffer) => reveal(mine.juan, { device });
    await look(devices.juan);
    await look(devices.juan);
    expect(await told(mine.juan, devices.juan)).toMatchObject({ seen: 0 });
    const [second, third, fourth] = [randomBytes(32), randomBytes(32), randomBytes(32)];
    await renew(pg, app, ana, mine.juan, second);
    expect(await told(mine.juan, second)).toMatchObject({ seen: 1 });
    // Not seen with the second.
    await renew(pg, app, ana, mine.juan, third);
    expect(await told(mine.juan, third)).toMatchObject({ seen: 1 });
    await look(third);
    expect(await told(mine.juan, third)).toMatchObject({ seen: 1 });
    await renew(pg, app, ana, mine.juan, fourth);
    expect(await told(mine.juan, fourth)).toMatchObject({ seen: 2 });
    expect(await told(mine.vale, devices.vale)).toMatchObject({ seen: 0 });
    await renew(pg, app, ana, mine.vale, second);
    expect(await told(mine.vale, second)).toMatchObject({ seen: 0 });
  });
});
