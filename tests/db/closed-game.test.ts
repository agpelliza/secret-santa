// What closes with the draw (draw-and-reveal, task 1.6): each change comes wholly before or
// wholly after it, and the database refuses the later ones by itself too. See the design,
// "What closes".
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { saveChoice, suggest, takeBack } from "@/server/exclusions";
import { addPeople, editGame, removePerson } from "@/server/games";
import { inDays } from "../support/dates";
import { admin, asAccount, asApp } from "../support/db";
import { devices, newAccount, newGame, overtaken, type Game } from "../support/db-game";
import { draw, fits, pairsOf } from "../support/db-draw";

const pg = admin();
const app = asApp();
let ana: string;
let mine: Game;
const juan = { device: devices.juan, account: null };
const EVERYONE = ["Ana", "Juan", "Pedro", "Vale"];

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

const drawIt = () => draw(app, mine.id, ana);
/** All that a draw closes, as it is stored. */
const stored = async () => JSON.stringify([
  await pg`select name, plays from app.members where game_id = ${mine.id}::uuid order by position`,
  await pg`select one_id, other_id from app.suggestions where game_id = ${mine.id}::uuid order by position`,
  await pg`select member_id, other_id, marked from app.choices where game_id = ${mine.id}::uuid order by 1, 2`,
  await pairsOf(pg, mine.id),
]);
const suggestion = async (one: string, other: string) =>
  (await pg`insert into app.suggestions (game_id, one_id, other_id) values (${mine.id}::uuid, ${one}::uuid, ${other}::uuid) returning id`)[0]!.id as string;
const typed = (plays: boolean | null) => ({ name: "Navidad 2026", you: "Anita", date: inDays(30), from: "", to: "", plays, keep: "12" });
const edit = (plays: boolean | null) => editGame(ana, mine.id, typed(plays), inDays(0));

describe("once a game is drawn", () => {
  it("the server answers so to each change it closes, and changes nothing", async () => {
    const pair = await suggestion(mine.ana, mine.vale);
    await saveChoice({ member: mine.juan, ...juan }, [mine.vale], []);
    expect(await drawIt()).toEqual({ answer: "drawn" });
    const before = await stored();
    expect(await addPeople(ana, mine.id, "Luz")).toBe("drawn");
    expect(await removePerson(ana, mine.id, mine.juan)).toBe("drawn");
    expect(await suggest(ana, mine.id, mine.juan, mine.vale)).toBe("drawn");
    expect(await takeBack(ana, mine.id, pair)).toBe("drawn");
    expect(await saveChoice({ member: mine.juan, ...juan }, [mine.vale], [mine.vale])).toBe("drawn");
    expect(await saveChoice({ member: mine.ana, device: null, account: ana }, [mine.vale], [mine.vale])).toBe("drawn");
    expect(await edit(false)).toEqual({ ok: false, errors: { plays: "drawn" } });
    expect(await stored()).toBe(before);
  });

  it("the details can still change, with a form that doesn't ask who plays or doesn't change it", async () => {
    await drawIt();
    expect(await edit(null)).toEqual({ ok: true });
    expect(await edit(true)).toEqual({ ok: true });
    expect(await pg`select g.name as game, m.name, m.plays from app.games g join app.members m on m.game_id = g.id and m.organizer where g.id = ${mine.id}::uuid`)
      .toEqual([{ game: "Navidad 2026", name: "Anita", plays: true }]);
  });

  it("the database refuses the server's own role each of them, without its checks", async () => {
    await suggestion(mine.ana, mine.vale);
    const change = (statement: string) => asAccount(app, ana, (tx) => tx.unsafe(statement));
    const [add, pair, stop] = [
      `insert into app.members (game_id, name) values ('${mine.id}', 'Luz')`,
      `insert into app.suggestions (game_id, one_id, other_id) values ('${mine.id}', '${mine.juan}', '${mine.pedro}')`,
      `update app.members set plays = false where id = '${mine.ana}'`,
    ];
    const [remove, take] = [`delete from app.members where id = '${mine.juan}' returning id`, `delete from app.suggestions where game_id = '${mine.id}' returning id`];
    await drawIt();
    const before = await stored();
    await expect(change(add)).rejects.toThrow(/row-level security/);
    await expect(change(pair)).rejects.toThrow(/row-level security/);
    await expect(change(stop)).rejects.toThrow(/drawn/);
    expect(await change(remove)).toHaveLength(0);
    expect(await change(take)).toHaveLength(0);
    expect(await stored()).toBe(before);
    // The same statements work in a game that isn't drawn.
    await pg`delete from secret.pairs where game_id = ${mine.id}::uuid`;
    await pg`update app.games set drawn_at = null where id = ${mine.id}::uuid`;
    for (const statement of [add, pair, stop]) await change(statement);
    expect(await change(take)).toHaveLength(2);
    expect(await change(remove)).toHaveLength(1);
  });

  it("links can still be marked as sent and replaced", async () => {
    await drawIt();
    await asAccount(app, ana, async (tx) => {
      expect(await tx`update app.links set sent = true where member_id = ${mine.vale}::uuid returning id`).toHaveLength(1);
      expect(await tx`delete from app.links where member_id = ${mine.juan}::uuid returning id`).toHaveLength(1);
      expect(await tx`insert into app.links (member_id, renewed) values (${mine.juan}::uuid, true) returning id`).toHaveLength(1);
    });
  });
});

describe("at the same moment as a draw", () => {
  /** The draw waits while something changes, and then the change waits while the game is drawn. */
  const changeFirst = (change: Parameters<typeof overtaken>[4]) => overtaken(pg, mine.id, "app.draw", drawIt, change);
  const drawFirst = <T>(query: string, change: () => Promise<T>) => overtaken(pg, mine.id, query, change, (tx) => draw(tx, mine.id, ana));

  it("[participants/the-list-closes-with-the-draw#removing-and-drawing-at-the-same-time]", async () => {
    expect(await changeFirst((tx) => tx`delete from app.members where id = ${mine.juan}::uuid`)).toEqual({ answer: "drawn" });
    expect(fits(await pairsOf(pg, mine.id), ["Ana", "Pedro", "Vale"])).toBe(true);
    mine = await newGame(pg, ana, false);
    expect(await drawFirst("for update", () => removePerson(ana, mine.id, mine.juan))).toBe("drawn");
    expect(fits(await pairsOf(pg, mine.id), EVERYONE)).toBe(true);
    for (let round = 0; round < 15; round++) {
      mine = await newGame(pg, ana, false);
      const [removed, drawn] = await Promise.all([removePerson(ana, mine.id, mine.juan), drawIt()]);
      expect(drawn).toEqual({ answer: "drawn" });
      expect(fits(await pairsOf(pg, mine.id), removed === "drawn" ? EVERYONE : ["Ana", "Pedro", "Vale"])).toBe(true);
    }
  });

  it("[exclusions/exclusions-close-with-the-draw#choosing-while-the-draw-runs]", async () => {
    const mark = () => saveChoice({ member: mine.juan, ...juan }, [mine.ana, mine.vale, mine.pedro], [mine.vale]);
    expect(await drawFirst("save_choice", mark)).toBe("drawn");
    expect(await pg`select 1 from app.choices where game_id = ${mine.id}::uuid`).toHaveLength(0);
    let saved = 0;
    for (let round = 0; round < 30; round++) {
      await pg`delete from app.games where organizer_id = ${ana}::uuid`;
      mine = await newGame(pg, ana);
      const [answer] = await Promise.all([mark(), drawIt()]);
      const [choice] = await pg`select marked from app.choices where member_id = ${mine.juan}::uuid and other_id = ${mine.vale}::uuid`;
      expect(choice?.marked).toBe(answer === "saved" ? true : undefined);
      const result = await pairsOf(pg, mine.id);
      if (answer === "saved") {
        saved++;
        expect([result.Juan === "Vale", result.Vale === "Juan"]).toEqual([false, false]);
      } else expect(answer).toBe("drawn");
      expect(fits(result, EVERYONE)).toBe(true);
    }
    console.log(`a choice came before the draw in ${saved} of 30 rounds`);
  });

  it("a suggestion, or an organizer who stops playing, comes wholly before or after it", async () => {
    // Vale is left with only one person, so a suggestion that wasn't seen would show at once.
    expect(await changeFirst((tx) => tx`insert into app.suggestions (game_id, one_id, other_id) values
      (${mine.id}::uuid, ${mine.vale}::uuid, ${mine.ana}::uuid), (${mine.id}::uuid, ${mine.vale}::uuid, ${mine.juan}::uuid)`)).toEqual({ answer: "drawn" });
    expect((await pairsOf(pg, mine.id)).Vale).toBe("Pedro");
    mine = await newGame(pg, ana, false);
    expect(await drawFirst("for update", () => suggest(ana, mine.id, mine.juan, mine.vale))).toBe("drawn");
    mine = await newGame(pg, ana, false);
    expect(await changeFirst((tx) => tx`update app.members set plays = false where id = ${mine.ana}::uuid`)).toEqual({ answer: "drawn" });
    expect(fits(await pairsOf(pg, mine.id), ["Juan", "Pedro", "Vale"])).toBe(true);
    mine = await newGame(pg, ana, false);
    expect(await drawFirst("for update", () => edit(false))).toEqual({ ok: false, errors: { plays: "drawn" } });
    expect(fits(await pairsOf(pg, mine.id), EVERYONE)).toBe(true);
  });
});
