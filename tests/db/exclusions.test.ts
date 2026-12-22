// Choices and suggestions (profiles-and-exclusions, tasks 1.3 and 1.4): what the database
// itself refuses, what counts for each person, and who may see and write it. See the design:
// "The tables" and "The functions".
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asAccount, asApp } from "../support/db";
import { devices, newAccount, newGame, newPerson, overtaken, plays, renew, type Game } from "../support/db-game";

const pg = admin();
const app = asApp();
let ana: string;
let other: string;
let mine: Game;
let theirs: Game;
type Proof = { device?: Buffer; account?: string };
type Choice = { marked: string[]; suggested: string[]; renewed: boolean };

const readChoice = async (member: string, { device, account }: Proof) =>
  ((await app`select app.read_choice(${member}::uuid, ${device ?? null}::bytea, ${account ?? null}::uuid) as choice`)[0]!.choice as Choice | null);
const saveChoice = async (member: string, { device, account }: Proof, listed: string[], marked: string[]) =>
  (await app`select app.save_choice(${member}::uuid, ${device ?? null}::bytea, ${account ?? null}::uuid, ${listed}::uuid[], ${marked}::uuid[]) as answer`)[0]!.answer as string | null;
const suggest = (account: string | null, game: string, one: string, another: string) =>
  asAccount(app, account, (tx) => tx`insert into app.suggestions (game_id, one_id, other_id) values (${game}::uuid, ${one}::uuid, ${another}::uuid) returning id`);
const takeBack = (account: string | null, id: string) => asAccount(app, account, (tx) => tx`delete from app.suggestions where id = ${id}::uuid returning id`);
const stored = async (member: string) =>
  Object.fromEntries((await pg`select o.name, c.marked from app.choices c join app.members o on o.id = c.other_id where c.member_id = ${member}::uuid`).map((row) => [row.name, row.marked]));

const juan = { device: devices.juan };
const vale = { device: devices.vale };
const nothing = { marked: [], suggested: [], renewed: false };
/** Everyone Juan's page lists. */
const others = () => [mine.ana, mine.vale, mine.pedro];
const notJuan = (): [string, Proof][] => [
  ["Vale's device", vale], ["an unknown device", { device: devices.nobody }], ["no device", {}],
  ["the organizer", { account: ana }], ["another account", { account: other }], ["both of them", { ...vale, account: ana }],
];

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

describe("the choices table", () => {
  it("is closed to the server's own role", async () => {
    for (const statement of ["select 1 from app.choices", "delete from app.choices", "update app.choices set marked = false", `insert into app.choices (game_id, member_id, other_id, marked) values ('${mine.id}', '${mine.ana}', '${mine.juan}', true)`]) {
      await expect(asAccount(app, ana, (tx) => tx.unsafe(statement)), statement).rejects.toThrow(/permission denied/);
    }
  });

  it("holds no pair across games, and nobody with themselves", async () => {
    const add = (game: string, one: string, another: string) => pg`insert into app.choices (game_id, member_id, other_id, marked) values (${game}::uuid, ${one}::uuid, ${another}::uuid, true)`;
    await expect(add(mine.id, mine.juan, theirs.juan)).rejects.toThrow(/foreign key/);
    await expect(add(theirs.id, mine.juan, theirs.juan)).rejects.toThrow(/foreign key/);
    await expect(add(mine.id, mine.juan, mine.juan)).rejects.toThrow(/check constraint/);
  });
});

describe("the suggestions table", () => {
  it("shows an account its own games' suggestions only", async () => {
    const [mineOne] = await suggest(ana, mine.id, mine.juan, mine.vale);
    await suggest(other, theirs.id, theirs.juan, theirs.vale);
    const seen = (account: string | null) => asAccount(app, account, (tx) => tx`select id from app.suggestions`);
    expect(await seen(ana)).toEqual([{ id: mineOne!.id }]);
    expect(await seen(null)).toHaveLength(0);
    expect(await takeBack(other, mineOne!.id as string)).toHaveLength(0);
    expect(await takeBack(null, mineOne!.id as string)).toHaveLength(0);
    expect(await takeBack(ana, mineOne!.id as string)).toHaveLength(1);
    expect(await seen(ana)).toHaveLength(0);
  });

  it("refuses another account's game, people of another game, a pair twice in any order, and oneself", async () => {
    await expect(suggest(ana, theirs.id, theirs.juan, theirs.vale)).rejects.toThrow(/row-level security/);
    await expect(suggest(null, mine.id, mine.juan, mine.vale)).rejects.toThrow(/row-level security/);
    await expect(suggest(ana, mine.id, mine.juan, theirs.vale)).rejects.toThrow(/foreign key/);
    await expect(suggest(ana, mine.id, mine.juan, mine.juan)).rejects.toThrow(/check constraint/);
    await suggest(ana, mine.id, mine.juan, mine.vale);
    await expect(suggest(ana, mine.id, mine.juan, mine.vale)).rejects.toThrow(/duplicate key/);
    await expect(suggest(ana, mine.id, mine.vale, mine.juan)).rejects.toThrow(/duplicate key/);
  });

  it("never lets the server change one", async () => {
    await expect(asAccount(app, ana, (tx) => tx`update app.suggestions set one_id = ${mine.pedro}::uuid`)).rejects.toThrow(/permission denied/);
  });
});

it("a new link says it replaced another, and nothing else about it can be changed", async () => {
  const added = await asAccount(app, ana, async (tx) => {
    await tx`delete from app.links where member_id = ${mine.juan}::uuid`;
    return tx`insert into app.links (member_id, renewed) values (${mine.juan}::uuid, true) returning id`;
  });
  expect(await pg`select renewed, used from app.links where id = ${added[0]!.id}::uuid`).toMatchObject([{ renewed: true, used: false }]);
  expect(await pg`select renewed from app.links where member_id = ${mine.vale}::uuid`).toMatchObject([{ renewed: false }]);
  await expect(asAccount(app, ana, (tx) => tx`update app.links set renewed = false`)).rejects.toThrow(/permission denied/);
});

describe("a choice", () => {
  it("is for the person's own device, or the organizing account about the organizer", async () => {
    expect(await saveChoice(mine.juan, juan, others(), [mine.pedro])).toBe("saved");
    expect(await saveChoice(mine.ana, { account: ana }, [mine.juan, mine.vale, mine.pedro], [mine.vale])).toBe("saved");
    for (const [who, proof] of notJuan()) {
      expect(await readChoice(mine.juan, proof), who).toBeNull();
      expect(await saveChoice(mine.juan, proof, others(), []), who).toBeNull();
    }
    for (const proof of [{ account: other }, juan, {}]) {
      expect(await readChoice(mine.ana, proof)).toBeNull();
      expect(await saveChoice(mine.ana, proof, [mine.vale], [])).toBeNull();
    }
    expect(await readChoice(mine.juan, juan)).toEqual({ ...nothing, marked: [mine.pedro] });
    expect(await readChoice(mine.ana, { account: ana })).toEqual({ ...nothing, marked: [mine.vale] });
    expect(await readChoice(mine.vale, vale)).toEqual(nothing);
  });

  it("follows the suggestion until the person saves with it in view", async () => {
    const [pair] = await suggest(ana, mine.id, mine.vale, mine.juan);
    expect(await readChoice(mine.juan, juan)).toEqual({ ...nothing, marked: [mine.vale], suggested: [mine.vale] });
    expect(await readChoice(mine.vale, vale)).toEqual({ ...nothing, marked: [mine.juan], suggested: [mine.juan] });
    expect(await readChoice(mine.pedro, { device: devices.pedro })).toEqual(nothing);
    await saveChoice(mine.juan, juan, others(), []);
    expect(await readChoice(mine.juan, juan)).toEqual({ ...nothing, suggested: [mine.vale] });
    expect(await readChoice(mine.vale, vale)).toEqual({ ...nothing, marked: [mine.juan], suggested: [mine.juan] });
    await takeBack(ana, pair!.id as string);
    expect(await readChoice(mine.vale, vale)).toEqual(nothing);
    // Made again, it doesn't undo what Juan decided.
    await suggest(ana, mine.id, mine.juan, mine.vale);
    expect((await readChoice(mine.juan, juan))!.marked).toEqual([]);
  });

  it("decides nothing about someone the page didn't list", async () => {
    const luz = await newPerson(pg, mine.id, "Luz");
    await suggest(ana, mine.id, mine.juan, luz);
    expect(await saveChoice(mine.juan, juan, others(), [mine.pedro])).toBe("saved");
    const choice = await readChoice(mine.juan, juan);
    expect([...choice!.marked].sort()).toEqual([mine.pedro, luz].sort());
    expect(choice!.suggested).toEqual([luz]);
    expect(await stored(mine.juan)).toEqual({ Ana: false, Vale: false, Pedro: true });
  });

  it("ignores people who aren't in the game, oneself, and someone marked but not listed", async () => {
    const strangers = [theirs.vale, randomUUID(), mine.juan];
    expect(await saveChoice(mine.juan, juan, [mine.vale, ...strangers], [mine.vale, mine.pedro, ...strangers])).toBe("saved");
    expect(await stored(mine.juan)).toEqual({ Vale: true });
    expect(await pg`select 1 from app.choices where other_id = ${theirs.vale}::uuid`).toHaveLength(0);
  });

  it("leaves someone who plays unmarked, listed or not, or changes nothing", async () => {
    await saveChoice(mine.juan, juan, others(), [mine.vale]);
    expect(await saveChoice(mine.juan, juan, others(), others())).toBe("everyone");
    expect(await saveChoice(mine.juan, juan, [mine.ana, mine.pedro], [mine.ana, mine.pedro])).toBe("everyone");
    // An organizer who doesn't play is nobody to leave unmarked.
    await plays(pg, mine.ana, false);
    expect(await saveChoice(mine.juan, juan, others(), [mine.vale, mine.pedro])).toBe("everyone");
    expect(await stored(mine.juan)).toEqual({ Ana: false, Vale: true, Pedro: false });
    // Whoever is suggested and not listed counts as marked.
    await plays(pg, mine.ana, true);
    await suggest(ana, mine.id, mine.pedro, mine.ana);
    expect(await saveChoice(mine.pedro, { device: devices.pedro }, [mine.juan, mine.vale], [mine.juan, mine.vale])).toBe("everyone");
  });

  it("saves nothing when nobody else plays", async () => {
    await plays(pg, mine.ana, false);
    await pg`delete from app.members where id in (${mine.vale}::uuid, ${mine.pedro}::uuid)`;
    expect(await saveChoice(mine.juan, juan, [mine.vale], [])).toBe("everyone");
    expect(await readChoice(mine.juan, juan)).toEqual(nothing);
  });

  it("goes with either of its two people, and so does a suggestion", async () => {
    await saveChoice(mine.juan, juan, others(), [mine.vale]);
    await saveChoice(mine.vale, vale, [mine.ana, mine.juan, mine.pedro], [mine.pedro]);
    await suggest(ana, mine.id, mine.vale, mine.pedro);
    await suggest(ana, mine.id, mine.ana, mine.juan);
    await asAccount(app, ana, (tx) => tx`delete from app.members where id = ${mine.vale}::uuid`);
    expect(await pg`select member_id, other_id from app.choices where game_id = ${mine.id}::uuid and ${mine.vale}::uuid in (member_id, other_id)`).toHaveLength(0);
    expect(await pg`select one_id from app.suggestions where game_id = ${mine.id}::uuid`).toMatchObject([{ one_id: mine.ana }]);
    await pg`delete from app.games where id = ${mine.id}::uuid`;
    expect(await pg`select 1 from app.choices where game_id = ${mine.id}::uuid`).toHaveLength(0);
    expect(await pg`select 1 from app.suggestions where game_id = ${mine.id}::uuid`).toHaveLength(0);
  });
});

describe("after a new link", () => {
  const phone = { device: devices.nobody };
  const renewed = () => renew(pg, app, ana, mine.juan, devices.nobody);

  it("the choice stays stored and hidden, and the answer is the same as if there were none", async () => {
    await suggest(ana, mine.id, mine.juan, mine.vale);
    await renewed();
    const never = await readChoice(mine.juan, phone);
    expect(never).toEqual({ marked: [mine.vale], suggested: [mine.vale], renewed: true });
    await renew(pg, app, ana, mine.juan, devices.juan);
    await saveChoice(mine.juan, juan, others(), [mine.pedro]);
    await renewed();
    expect(await readChoice(mine.juan, juan)).toBeNull();
    expect(await readChoice(mine.juan, phone)).toEqual(never);
    expect(await stored(mine.juan)).toEqual({ Ana: false, Vale: false, Pedro: true });
  });

  it("a refused save answers the same whatever the hidden choice holds, and leaves it stored", async () => {
    // Pedro isn't listed: hidden, he may be marked or not, and the answer can't tell which.
    const [listed, marked] = [[mine.ana, mine.vale], [mine.ana, mine.vale]];
    for (const hidden of [[], [mine.pedro], [mine.vale]]) {
      await renew(pg, app, ana, mine.juan, devices.juan);
      await saveChoice(mine.juan, juan, others(), hidden);
      const before = await stored(mine.juan);
      await renewed();
      expect(await saveChoice(mine.juan, phone, others(), others())).toBe("everyone");
      expect(await stored(mine.juan)).toEqual(before);
      expect(await saveChoice(mine.juan, phone, listed, marked)).toBe("saved");
    }
  });

  it("saving replaces what was hidden, and the note goes once everyone listed is decided", async () => {
    await saveChoice(mine.juan, juan, others(), [mine.pedro]);
    await renewed();
    await saveChoice(mine.juan, phone, [mine.ana, mine.vale], [mine.vale]);
    expect(await readChoice(mine.juan, phone)).toEqual({ ...nothing, marked: [mine.vale], renewed: true });
    await saveChoice(mine.juan, phone, others(), [mine.vale]);
    expect(await readChoice(mine.juan, phone)).toEqual({ ...nothing, marked: [mine.vale] });
    expect(await stored(mine.juan)).toEqual({ Ana: false, Vale: true, Pedro: false });
  });

  it("keeps a hidden choice about an organizer who isn't playing", async () => {
    await saveChoice(mine.juan, juan, others(), [mine.ana]);
    await plays(pg, mine.ana, false);
    await renewed();
    expect(await saveChoice(mine.juan, phone, [mine.vale, mine.pedro], [mine.pedro])).toBe("saved");
    expect(await readChoice(mine.juan, phone)).toEqual({ ...nothing, marked: [mine.pedro] });
    await plays(pg, mine.ana, true);
    expect(await readChoice(mine.juan, phone)).toEqual({ ...nothing, marked: [mine.pedro], renewed: true });
    expect(await stored(mine.juan)).toEqual({ Ana: true, Vale: false, Pedro: true });
  });
});

describe("an organizer who stops playing", () => {
  it("is shown to nobody, has no choice, and finds everything back", async () => {
    await saveChoice(mine.juan, juan, others(), [mine.ana]);
    await saveChoice(mine.ana, { account: ana }, [mine.juan, mine.vale, mine.pedro], [mine.pedro]);
    await suggest(ana, mine.id, mine.ana, mine.vale);
    await plays(pg, mine.ana, false);
    expect(await readChoice(mine.juan, juan)).toEqual(nothing);
    expect(await readChoice(mine.vale, vale)).toEqual(nothing);
    expect(await readChoice(mine.ana, { account: ana })).toBeNull();
    expect(await saveChoice(mine.ana, { account: ana }, [mine.juan], [])).toBeNull();
    await plays(pg, mine.ana, true);
    expect((await readChoice(mine.juan, juan))!.marked).toEqual([mine.ana]);
    expect((await readChoice(mine.vale, vale))!.marked).toEqual([mine.ana]);
    expect((await readChoice(mine.ana, { account: ana }))!.marked).toEqual([mine.pedro]);
  });

  it("while someone chooses is still decided about", async () => {
    await plays(pg, mine.ana, false);
    expect(await saveChoice(mine.juan, juan, others(), [mine.ana, mine.pedro])).toBe("saved");
    await plays(pg, mine.ana, true);
    expect([...(await readChoice(mine.juan, juan))!.marked].sort()).toEqual([mine.ana, mine.pedro].sort());
  });
});

it("a choice that waits for a new link, a removal or an organizer who stops playing is refused", async () => {
  const save = (member: string, proof: Proof) => () => saveChoice(member, proof, [mine.ana, mine.pedro], [mine.pedro]);
  expect(await overtaken(pg, mine.id, "save_choice", save(mine.juan, juan), (tx) => tx`delete from app.links where member_id = ${mine.juan}::uuid`)).toBeNull();
  expect(await overtaken(pg, mine.id, "save_choice", save(mine.vale, vale), (tx) => tx`delete from app.members where id = ${mine.vale}::uuid`)).toBeNull();
  expect(await overtaken(pg, mine.id, "save_choice", save(mine.ana, { account: ana }), (tx) => plays(tx, mine.ana, false))).toBeNull();
  expect(await pg`select 1 from app.choices where game_id = ${mine.id}::uuid`).toHaveLength(0);
});
