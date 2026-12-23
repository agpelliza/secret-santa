// People's links (join-by-link, tasks 1.3 and 1.4): what the database itself refuses, and
// what each device may see. See the design: "The table" and "What a device may see".
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { inDays } from "../support/dates";
import { admin, asAccount, asApp, unique } from "../support/db";

const pg = admin();
const app = asApp();
const ana = randomUUID();
const other = randomUUID();
const device = randomBytes(32);
const device2 = randomBytes(32);
const date = inDays(30);
type Ids = { game: string; organizer: string; juan: string; vale: string; juansLink: string };
let mine: Ids;
let theirs: Ids;

async function gameOf(account: string, organizer: string): Promise<Ids> {
  const [game] = await pg`insert into app.games (organizer_id, name, delivery_date, budget_min) values (${account}::uuid, 'Navidad', ${date}, 15000) returning id`;
  const add = async (name: string, isOrganizer = false) =>
    (await pg`insert into app.members (game_id, name, organizer) values (${game!.id}::uuid, ${name}, ${isOrganizer}) returning id`)[0]!.id as string;
  const [first, juan, vale] = [await add(organizer, true), await add("Juan"), await add("Vale")];
  const [link] = await pg`insert into app.links (member_id) values (${juan}::uuid) returning id`;
  await pg`insert into app.links (member_id) values (${vale}::uuid)`;
  return { game: game!.id as string, organizer: first, juan, vale, juansLink: link!.id as string };
}
const open = async (link: string, by: Buffer | null, account: string | null = null) =>
  (await app`select * from app.open_link(${link}::uuid, ${by}::bytea, ${account}::uuid)`)[0] ?? null;
const use = async (link: string, by: Buffer | null, account: string | null = null) =>
  ((await app`select app.use_link(${link}::uuid, ${by}::bytea, ${account}::uuid) as id`)[0]!.id as string | null);
const page = async (member: string, by: Buffer | null) =>
  ((await app`select app.participant_game(${member}::uuid, ${by}::bytea) as game`)[0]!.game as Record<string, unknown> | null);

beforeAll(async () => {
  await pg`insert into app.accounts (id, auth_user_id, email) values
    (${ana}::uuid, ${randomUUID()}::uuid, ${`links-a-${unique()}@example.com`}), (${other}::uuid, ${randomUUID()}::uuid, ${`links-b-${unique()}@example.com`})`;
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

describe("the links table", () => {
  it("shows an account the links of its own games only, and nobody else any", async () => {
    const seen = (account: string | null) => asAccount(app, account, (tx) => tx`select member_id from app.links`);
    expect((await seen(ana)).map((r) => r.member_id).sort()).toEqual([mine.juan, mine.vale].sort());
    expect(await seen(randomUUID())).toHaveLength(0);
    expect(await seen(null)).toHaveLength(0);
  });

  it("lets an account mark, replace and add links in its own games only", async () => {
    const marked = (account: string | null, link: string) => asAccount(app, account, (tx) => tx`update app.links set sent = true where id = ${link}::uuid returning id`);
    expect(await marked(ana, mine.juansLink)).toHaveLength(1);
    expect(await marked(ana, theirs.juansLink)).toHaveLength(0);
    expect(await marked(null, mine.juansLink)).toHaveLength(0);
    const deleted = (link: string) => asAccount(app, ana, (tx) => tx`delete from app.links where id = ${link}::uuid returning id`);
    expect(await deleted(theirs.juansLink)).toHaveLength(0);
    expect(await deleted(mine.juansLink)).toHaveLength(1);
    const added = (member: string) => asAccount(app, ana, (tx) => tx`insert into app.links (member_id) values (${member}::uuid) returning id, sent, used`);
    expect(await added(mine.juan)).toMatchObject([{ sent: false, used: false }]);
    await pg`delete from app.links where member_id = ${theirs.juan}::uuid`;
    await expect(added(theirs.juan)).rejects.toThrow(/row-level security/);
  });

  it("holds one link per person, and none for the organizer", async () => {
    await expect(asAccount(app, ana, (tx) => tx`insert into app.links (member_id) values (${mine.juan}::uuid)`)).rejects.toThrow(/duplicate key/);
    await expect(asAccount(app, ana, (tx) => tx`insert into app.links (member_id) values (${mine.organizer}::uuid)`)).rejects.toThrow(/row-level security/);
  });

  it("never lets the server read, set or clear a device, choose a link's id, or hand it to someone else", async () => {
    for (const statement of [
      "select device_hash from app.links", "select * from app.links", "update app.links set device_hash = null", "update app.links set used = false",
      "update app.links set id = gen_random_uuid()", `update app.links set member_id = '${mine.vale}'`,
      `insert into app.links (member_id, device_hash) values ('${mine.juan}', '\\x01')`, `insert into app.links (id, member_id) values (gen_random_uuid(), '${mine.juan}')`,
    ]) {
      await expect(asAccount(app, ana, (tx) => tx.unsafe(statement)), statement).rejects.toThrow(/permission denied|can only be updated to DEFAULT/);
    }
  });

  it("says a link is used exactly when it has a device", async () => {
    const used = async () => (await pg`select used from app.links where id = ${mine.juansLink}::uuid`)[0]!.used;
    expect(await used()).toBe(false);
    await pg`update app.links set device_hash = ${device}::bytea where id = ${mine.juansLink}::uuid`;
    expect(await used()).toBe(true);
  });

  it("goes with its person and its game", async () => {
    await asAccount(app, ana, (tx) => tx`delete from app.members where id = ${mine.juan}::uuid`);
    const left = () => pg`select member_id from app.links where member_id in (${mine.juan}::uuid, ${mine.vale}::uuid)`;
    expect((await left()).map((r) => r.member_id)).toEqual([mine.vale]);
    await pg`delete from app.games where id = ${mine.game}::uuid`;
    expect(await left()).toHaveLength(0);
  });
});

describe("opening a link", () => {
  const nothing = { member_id: null, game_id: null, name: null, organizer: null, game: null, used: null };

  it("asks an unused link's question with three names, and nothing else", async () => {
    for (const [by, account] of [[device, null], [null, null], [device, other]] as const) {
      expect(await open(mine.juansLink, by, account)).toEqual({ ...nothing, state: "unused", name: "Juan", organizer: "Ana", game: "Navidad" });
    }
  });

  it("changes nothing", async () => {
    await open(mine.juansLink, device);
    expect(await pg`select sent, used from app.links where id = ${mine.juansLink}::uuid`).toMatchObject([{ sent: false, used: false }]);
  });

  it("tells the device that used it whose page it opens, whoever is signed in there", async () => {
    await use(mine.juansLink, device);
    for (const account of [null, other, ana]) expect(await open(mine.juansLink, device, account)).toEqual({ ...nothing, state: "here", member_id: mine.juan });
  });

  it("tells any other device only who organizes", async () => {
    await use(mine.juansLink, device);
    for (const by of [device2, null]) expect(await open(mine.juansLink, by, other)).toEqual({ ...nothing, state: "elsewhere", organizer: "Ana" });
  });

  it("tells the organizer whose it is, and whether it was used", async () => {
    const answer = { ...nothing, state: "organizer", member_id: mine.juan, game_id: mine.game, name: "Juan" };
    expect(await open(mine.juansLink, device2, ana)).toEqual({ ...answer, used: false });
    await use(mine.juansLink, device);
    expect(await open(mine.juansLink, device2, ana)).toEqual({ ...answer, used: true });
  });

  it("answers nothing for a link that isn't there", async () => {
    expect(await open(randomUUID(), device)).toBeNull();
  });
});

describe("using a link", () => {
  it("ties it to one device, which may ask again", async () => {
    expect(await use(mine.juansLink, device)).toBe(mine.juan);
    expect(await use(mine.juansLink, device)).toBe(mine.juan);
    expect(await use(mine.juansLink, device2)).toBeNull();
    expect((await pg`select device_hash from app.links where id = ${mine.juansLink}::uuid`)[0]!.device_hash).toEqual(device);
  });

  it("is refused to the game's organizer, and to a device without a cookie", async () => {
    expect(await use(mine.juansLink, device, ana)).toBeNull();
    expect(await use(mine.juansLink, null)).toBeNull();
    expect((await open(mine.juansLink, device))!.state).toBe("unused");
    expect(await use(mine.juansLink, device, other)).toBe(mine.juan);
  });

  it("lets exactly one of two devices in when both ask at once", async () => {
    for (let round = 0; round < 25; round++) {
      const [link] = await pg`update app.links set device_hash = null where id = ${mine.juansLink}::uuid returning id`;
      const answers = await Promise.all([device, device2].map((by) => use(link!.id as string, by)));
      expect(answers.filter((id) => id === mine.juan), `round ${round}`).toHaveLength(1);
    }
  });
});

describe("a participant's page", () => {
  it("gives the person's device the game and its people, and nothing about anyone's link", async () => {
    await use(mine.juansLink, device);
    const [{ deleteOn } = {}] = await pg`select to_char((delivery_date + interval '1 year')::date, 'YYYY-MM-DD') as "deleteOn" from app.games where id = ${mine.game}::uuid`;
    expect(await page(mine.juan, device)).toEqual({
      name: "Navidad", date, deleteOn, budgetMin: 15000, budgetMax: null, wrote: false, drawn: false, ownList: false, seen: 0,
      people: [
        { id: mine.organizer, name: "Ana", organizer: true, plays: true },
        { id: mine.juan, name: "Juan", organizer: false, plays: true },
        { id: mine.vale, name: "Vale", organizer: false, plays: true },
      ],
    });
  });

  it("gives nothing to any other device, for anyone else's page, or before the link is used", async () => {
    expect(await page(mine.juan, device)).toBeNull();
    expect(await page(mine.juan, null)).toBeNull();
    await use(mine.juansLink, device);
    for (const [member, by] of [[mine.juan, device2], [mine.juan, null], [mine.vale, device], [mine.organizer, device], [theirs.juan, device], [randomUUID(), device]] as const) {
      expect(await page(member, by)).toBeNull();
    }
  });

  it("closes at once when the link is replaced", async () => {
    await use(mine.juansLink, device);
    await asAccount(app, ana, async (tx) => {
      await tx`delete from app.links where id = ${mine.juansLink}::uuid`;
      await tx`insert into app.links (member_id) values (${mine.juan}::uuid)`;
    });
    expect(await page(mine.juan, device)).toBeNull();
    expect(await open(mine.juansLink, device)).toBeNull();
  });
});
