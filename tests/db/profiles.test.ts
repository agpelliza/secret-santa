// Profiles and wishes (profiles-and-exclusions, tasks 1.3 and 1.4): what the database itself
// refuses, and what each device and account may read and write. See the design: "The tables"
// and "The functions".
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asAccount, asApp } from "../support/db";
import { devices, newAccount, newGame, overtaken, plays, renew, type Game } from "../support/db-game";

const pg = admin();
const app = asApp();
let ana: string;
let other: string;
let mine: Game;
let theirs: Game;
type Proof = { device?: Buffer; account?: string };
type Profile = { name: string; about: string | null; wishes: { id: string; title: string; detail: string | null }[] };

const read = async (person: string, member: string, { device, account }: Proof) =>
  ((await app`select app.read_profile(${person}::uuid, ${member}::uuid, ${device ?? null}::bytea, ${account ?? null}::uuid) as profile`)[0]!.profile as Profile | null);
const saveAbout = async (member: string, { device, account }: Proof, about: string) =>
  (await app`select app.save_about(${member}::uuid, ${device ?? null}::bytea, ${account ?? null}::uuid, ${about}) as saved`)[0]!.saved as boolean;
const saveWish = async (member: string, { device, account }: Proof, id: string, title: string, detail: string | null = null) =>
  (await app`select app.save_wish(${member}::uuid, ${device ?? null}::bytea, ${account ?? null}::uuid, ${id}::uuid, ${title}, ${detail}) as answer`)[0]!.answer as string | null;
const deleteWish = async (member: string, { device, account }: Proof, id: string) =>
  (await app`select app.delete_wish(${member}::uuid, ${device ?? null}::bytea, ${account ?? null}::uuid, ${id}::uuid) as deleted`)[0]!.deleted as boolean;
const stored = async (member: string) => ({
  about: ((await pg`select about from app.profiles where member_id = ${member}::uuid`)[0]?.about as string | undefined) ?? null,
  wishes: (await pg`select title from app.wishes where member_id = ${member}::uuid order by position`).map((row) => row.title as string),
});

/** Everyone who isn't Juan's device: whoever they are, they may not write as Juan. */
const notJuan = (): [string, Proof][] => [
  ["Vale's device", { device: devices.vale }], ["an unknown device", { device: devices.nobody }], ["no device", {}],
  ["the organizer", { account: ana }], ["another account", { account: other }], ["both of them", { device: devices.vale, account: ana }],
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

describe("the tables", () => {
  it("are closed to the server's own role", async () => {
    for (const table of ["profiles", "wishes"]) {
      for (const statement of [`select 1 from app.${table}`, `delete from app.${table}`, `insert into app.${table} (member_id) values ('${mine.ana}')`, `update app.${table} set member_id = member_id`]) {
        await expect(asAccount(app, ana, (tx) => tx.unsafe(statement)), statement).rejects.toThrow(/permission denied/);
      }
    }
  });

  it("repeat the limits", async () => {
    const [about, title, detail] = ["🎁".repeat(1000), "ñ".repeat(80), "é".repeat(300)];
    expect(await saveAbout(mine.juan, { device: devices.juan }, about)).toBe(true);
    expect(await saveWish(mine.juan, { device: devices.juan }, randomUUID(), title, detail)).toBe("saved");
    await expect(saveAbout(mine.juan, { device: devices.juan }, `${about}a`)).rejects.toThrow(/check constraint/);
    for (const [t, d] of [[`${title}a`, null], ["", null], ["Libro", `${detail}a`], ["Libro", ""]] as const) {
      await expect(saveWish(mine.juan, { device: devices.juan }, randomUUID(), t, d), `${t} ${d}`).rejects.toThrow(/check constraint/);
    }
  });

  it("go with their person and their game", async () => {
    for (const [member, proof] of [[mine.juan, { device: devices.juan }], [mine.vale, { device: devices.vale }]] as const) {
      await saveAbout(member, proof, "Hola");
      await saveWish(member, proof, randomUUID(), "Libro");
    }
    await asAccount(app, ana, (tx) => tx`delete from app.members where id = ${mine.juan}::uuid`);
    expect(await stored(mine.juan)).toEqual({ about: null, wishes: [] });
    expect(await stored(mine.vale)).toEqual({ about: "Hola", wishes: ["Libro"] });
    await pg`delete from app.games where id = ${mine.id}::uuid`;
    expect(await stored(mine.vale)).toEqual({ about: null, wishes: [] });
  });
});

describe("writing a profile", () => {
  it("is for the person's own device", async () => {
    const wish = randomUUID();
    expect(await saveAbout(mine.juan, { device: devices.juan }, "Hola")).toBe(true);
    expect(await saveWish(mine.juan, { device: devices.juan }, wish, "Libro", "Azul")).toBe("saved");
    for (const [who, proof] of notJuan()) {
      expect(await saveAbout(mine.juan, proof, "Robado"), who).toBe(false);
      expect(await saveAbout(mine.juan, proof, ""), who).toBe(false);
      expect(await saveWish(mine.juan, proof, wish, "Robado"), who).toBeNull();
      expect(await saveWish(mine.juan, proof, randomUUID(), "Robado"), who).toBeNull();
      expect(await deleteWish(mine.juan, proof, wish), who).toBe(false);
    }
    expect(await read(mine.juan, mine.juan, { device: devices.juan })).toEqual({ name: "Juan", about: "Hola", wishes: [{ id: wish, title: "Libro", detail: "Azul" }] });
  });

  it("is for the organizing account, about the organizer only", async () => {
    expect(await saveAbout(mine.ana, { account: ana }, "Soy Ana")).toBe(true);
    expect(await saveWish(mine.ana, { account: ana }, randomUUID(), "Té")).toBe("saved");
    for (const proof of [{ account: other }, { device: devices.juan }, {}]) {
      expect(await saveAbout(mine.ana, proof, "Robado")).toBe(false);
      expect(await saveWish(mine.ana, proof, randomUUID(), "Robado")).toBeNull();
    }
    expect(await stored(mine.ana)).toEqual({ about: "Soy Ana", wishes: ["Té"] });
  });

  it("is closed to an organizer who doesn't play, and keeps what they wrote", async () => {
    const wish = randomUUID();
    await saveAbout(mine.ana, { account: ana }, "Soy Ana");
    await saveWish(mine.ana, { account: ana }, wish, "Té");
    await plays(pg, mine.ana, false);
    expect(await saveAbout(mine.ana, { account: ana }, "Otra cosa")).toBe(false);
    expect(await saveWish(mine.ana, { account: ana }, wish, "Otra cosa")).toBeNull();
    expect(await deleteWish(mine.ana, { account: ana }, wish)).toBe(false);
    expect(await read(mine.ana, mine.ana, { account: ana })).toBeNull();
    await plays(pg, mine.ana, true);
    expect(await read(mine.ana, mine.ana, { account: ana })).toMatchObject({ about: "Soy Ana", wishes: [{ title: "Té" }] });
  });

  it("leaves no row for an empty text", async () => {
    await saveAbout(mine.juan, { device: devices.juan }, "Hola");
    expect(await saveAbout(mine.juan, { device: devices.juan }, "")).toBe(true);
    expect(await saveAbout(mine.juan, { device: devices.juan }, "")).toBe(true);
    expect(await pg`select 1 from app.profiles where member_id = ${mine.juan}::uuid`).toHaveLength(0);
  });

  it("changes a wish in its place, and adds a deleted one again at the end", async () => {
    const juan = { device: devices.juan };
    const [first, second] = [randomUUID(), randomUUID()];
    await saveWish(mine.juan, juan, first, "Uno", "Detalle");
    await saveWish(mine.juan, juan, second, "Dos");
    await saveWish(mine.juan, juan, first, "Uno cambiado");
    expect((await read(mine.juan, mine.juan, juan))!.wishes).toEqual([{ id: first, title: "Uno cambiado", detail: null }, { id: second, title: "Dos", detail: null }]);
    expect(await deleteWish(mine.juan, juan, first)).toBe(true);
    expect(await deleteWish(mine.juan, juan, first)).toBe(true);
    await saveWish(mine.juan, juan, first, "De nuevo");
    expect((await stored(mine.juan)).wishes).toEqual(["Dos", "De nuevo"]);
  });

  it("can't touch another person's wish by naming its id", async () => {
    const wish = randomUUID();
    await saveWish(mine.vale, { device: devices.vale }, wish, "De Vale");
    expect(await saveWish(mine.juan, { device: devices.juan }, wish, "De Juan")).toBe("saved");
    expect(await deleteWish(mine.juan, { device: devices.juan }, wish)).toBe(true);
    expect((await stored(mine.vale)).wishes).toEqual(["De Vale"]);
  });

  it("holds 20 wishes, whose change is never refused", async () => {
    const juan = { device: devices.juan };
    const ids = Array.from({ length: 21 }, () => randomUUID());
    // The last two at once, from 19.
    for (const id of ids.slice(0, 19)) await saveWish(mine.juan, juan, id, "Deseo");
    const answers = await Promise.all(ids.slice(19).map((id) => saveWish(mine.juan, juan, id, "Último")));
    expect(answers.sort()).toEqual(["full", "saved"]);
    expect((await stored(mine.juan)).wishes).toHaveLength(20);
    expect(await saveWish(mine.juan, juan, ids[0]!, "Cambiado")).toBe("saved");
    expect(await saveWish(mine.vale, { device: devices.vale }, randomUUID(), "De Vale")).toBe("saved");
  });
});

describe("reading a profile", () => {
  beforeEach(async () => {
    await saveAbout(mine.vale, { device: devices.vale }, "Soy Vale");
    await pg`insert into app.profiles (member_id, about) values (${theirs.vale}::uuid, 'De otro juego')`;
  });

  it("is for the people of the game and its organizer, playing or not", async () => {
    const vale = { name: "Vale", about: "Soy Vale", wishes: [] };
    expect(await read(mine.vale, mine.juan, { device: devices.juan })).toEqual(vale);
    expect(await read(mine.vale, mine.ana, { account: ana })).toEqual(vale);
    await plays(pg, mine.ana, false);
    expect(await read(mine.vale, mine.ana, { account: ana })).toEqual(vale);
    expect(await read(mine.pedro, mine.juan, { device: devices.juan })).toEqual({ name: "Pedro", about: null, wishes: [] });
  });

  it("gives nothing about an organizer who doesn't play, or a person who isn't there", async () => {
    await saveAbout(mine.ana, { account: ana }, "Soy Ana");
    await plays(pg, mine.ana, false);
    expect(await read(mine.ana, mine.juan, { device: devices.juan })).toBeNull();
    expect(await read(randomUUID(), mine.juan, { device: devices.juan })).toBeNull();
  });

  it("gives nothing to anyone else", async () => {
    for (const [who, proof] of notJuan()) expect(await read(mine.vale, mine.juan, proof), who).toBeNull();
    for (const proof of [{ account: other }, { device: devices.juan }, {}]) expect(await read(mine.vale, mine.ana, proof)).toBeNull();
  });

  it("never crosses games, nor for one organizer with two", async () => {
    expect(await read(theirs.vale, mine.juan, { device: devices.juan })).toBeNull();
    expect(await read(theirs.vale, mine.ana, { account: ana })).toBeNull();
    const second = await newGame(pg, ana, false);
    expect(await read(second.vale, mine.ana, { account: ana })).toBeNull();
    expect(await read(second.vale, second.ana, { account: ana })).toMatchObject({ name: "Vale" });
    expect(await saveAbout(second.ana, { account: ana }, "En el segundo")).toBe(true);
    expect((await stored(mine.ana)).about).toBeNull();
  });
});

describe("a participant's page", () => {
  it("says whether they wrote something themselves, and nothing about anyone else", async () => {
    const page = async () => (await app`select app.participant_game(${mine.juan}::uuid, ${devices.juan}::bytea) as game`)[0]!.game as { wrote: boolean };
    await saveAbout(mine.vale, { device: devices.vale }, "Soy Vale");
    const before = await page();
    expect(before.wrote).toBe(false);
    const wish = randomUUID();
    await saveWish(mine.juan, { device: devices.juan }, wish, "Libro");
    expect(await page()).toEqual({ ...before, wrote: true });
    await deleteWish(mine.juan, { device: devices.juan }, wish);
    expect((await page()).wrote).toBe(false);
    await saveAbout(mine.juan, { device: devices.juan }, "Hola");
    expect((await page()).wrote).toBe(true);
  });
});

describe("a write that waits for another change", () => {
  const wish = randomUUID();
  const writes: [string, string, (member: string, proof: Proof) => Promise<unknown>, unknown][] = [
    ["save_about", "a text", (member, proof) => saveAbout(member, proof, "Tarde"), false],
    ["save_wish", "a wish", (member, proof) => saveWish(member, proof, wish, "Tarde"), null],
    ["delete_wish", "deleting a wish", (member, proof) => deleteWish(member, proof, wish), false],
  ];

  it.each(writes)("%s is refused after a new link, a removal, and an organizer who stops playing", async (name, _what, write, refused) => {
    await saveAbout(mine.juan, { device: devices.juan }, "Antes");
    await saveWish(mine.juan, { device: devices.juan }, wish, "Antes");
    const replace = (tx: typeof pg) => tx`delete from app.links where member_id = ${mine.juan}::uuid`;
    expect(await overtaken(pg, mine.id, name, () => write(mine.juan, { device: devices.juan }), replace)).toBe(refused);
    expect(await stored(mine.juan)).toEqual({ about: "Antes", wishes: ["Antes"] });
    expect(await overtaken(pg, mine.id, name, () => write(mine.vale, { device: devices.vale }), (tx) => tx`delete from app.members where id = ${mine.vale}::uuid`)).toBe(refused);
    expect(await stored(mine.vale)).toEqual({ about: null, wishes: [] });
    expect(await overtaken(pg, mine.id, name, () => write(mine.ana, { account: ana }), (tx) => plays(tx, mine.ana, false))).toBe(refused);
    expect(await stored(mine.ana)).toEqual({ about: null, wishes: [] });
  });

  it("never fails when a removal comes at the same moment", async () => {
    for (let round = 0; round < 25; round++) {
      const { id, juan } = round ? await newGame(pg, ana) : mine;
      const [saved] = await Promise.all([
        saveWish(juan, { device: devices.juan }, randomUUID(), "Libro"),
        asAccount(app, ana, async (tx) => {
          await tx`select 1 from app.games where id = ${id}::uuid for update`;
          await tx`delete from app.members where id = ${juan}::uuid`;
        }),
      ]);
      expect(["saved", null]).toContain(saved);
      expect((await stored(juan)).wishes).toEqual([]);
    }
  });

  it("closes to the old device after a new link, and opens to the new one", async () => {
    await renew(pg, app, ana, mine.juan, devices.nobody);
    expect(await saveAbout(mine.juan, { device: devices.juan }, "Tarde")).toBe(false);
    expect(await read(mine.vale, mine.juan, { device: devices.juan })).toBeNull();
    expect(await saveAbout(mine.juan, { device: devices.nobody }, "Nuevo")).toBe(true);
  });
});
