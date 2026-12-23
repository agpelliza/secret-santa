// The draw itself (draw-and-reveal, task 1.4): who can be drawn for whom, by chance, once,
// and who is named when it can't be done. See the design, "How it draws".
import { randomInt } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { admin, asAccount, asApp } from "../support/db";
import { devices, newAccount, newGame, renew } from "../support/db-game";
import { choose, draw, drawGroup, each, fits, manyDraws, newGroup, p, pairsOf, suggest, upTo, type Group, type Pair } from "../support/db-draw";

const pg = admin();
const app = asApp();
const LONG = 60_000;
let ana: string;
let other: string;

beforeAll(async () => {
  [ana, other] = [await newAccount(pg), await newAccount(pg)];
});
beforeEach(() => pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`);
afterAll(async () => {
  await pg`delete from app.games where organizer_id in (${ana}::uuid, ${other}::uuid)`;
  await pg`delete from app.accounts where id in (${ana}::uuid, ${other}::uuid)`;
  await Promise.all([pg.end(), app.end()]);
});

const group = (count: number, organizerPlays = true) => newGroup(pg, ana, count, organizerPlays);
const names = (count: number) => upTo(count).map((n) => `P${n}`);
const some = <T>(all: T[], chance: number) => all.filter(() => randomInt(1000) < chance * 1000);
/** Every pair, both ways round. */
const bothWays = (count: number): Pair[] => each(upTo(count)).flatMap(([one, other]): Pair[] => [[one, other], [other, one]]);
/** The numbers of the people an answer names. */
const named = (of: Group, people: string[] | undefined) => (people ?? []).map((id) => of.people.indexOf(id) + 1);
/** All that is stored about a game's draw, and that the organizer may read. */
const stands = async (of: Group) => asAccount(app, ana, (tx) => tx`select g.drawn_at, g.own_list, g.stuck, g.named, m.name, m.left_out
  from app.games g join app.members m on m.game_id = g.id where g.id = ${of.id}::uuid order by m.position`);
const together = (results: Record<string, string>[], one: number, another: number) =>
  results.filter((result) => result[`P${one}`] === `P${another}` || result[`P${another}`] === `P${one}`).length;

/** By trying everything: the most people who can be given someone, and everyone whom some best attempt leaves out. */
function exhaustive(count: number, apart: Set<string>): number[] {
  let best = -1;
  let out = new Set<number>();
  const go = (giver: number, taken: Set<number>, without: number[]) => {
    if (giver > count) {
      const placed = count - without.length;
      if (placed > best) [best, out] = [placed, new Set()];
      if (placed === best) without.forEach((n) => out.add(n));
      return;
    }
    for (const to of upTo(count)) {
      if (to === giver || taken.has(to) || apart.has(`${giver}-${to}`)) continue;
      go(giver + 1, new Set(taken).add(to), without);
    }
    go(giver + 1, taken, [...without, giver]);
  };
  go(1, new Set(), []);
  return [...out].sort((a, b) => a - b);
}

describe("a draw", () => {
  it("is for the account that organizes the game, and happens once", async () => {
    const mine = await group(4);
    expect(await draw(app, mine.id, other)).toBeNull();
    expect(await draw(app, mine.id, null)).toBeNull();
    expect(await draw(app, mine.id, other, true)).toBeNull();
    expect(await pairsOf(pg, mine.id)).toEqual({});
    expect(await drawGroup(app, mine)).toEqual({ answer: "drawn" });
    const result = await pairsOf(pg, mine.id);
    expect(fits(result, names(4))).toBe(true);
    expect(await drawGroup(app, mine)).toEqual({ answer: "already" });
    expect(await drawGroup(app, mine, true)).toEqual({ answer: "already" });
    expect(await pairsOf(pg, mine.id)).toEqual(result);
    expect((await stands(mine))[0]).toMatchObject({ drawn_at: expect.any(Date), own_list: false, stuck: false, named: null });
  });

  it("needs three people who play, and leaves out an organizer who doesn't", async () => {
    const three = await group(3, false);
    expect(await drawGroup(app, three)).toEqual({ answer: "few" });
    const four = await group(4, false);
    expect(await drawGroup(app, four)).toEqual({ answer: "drawn" });
    expect(fits(await pairsOf(pg, four.id), ["P2", "P3", "P4"])).toBe(true);
  });

  it("[draw/run-the-draw#kept-apart]", async () => {
    const four = await group(4);
    await choose(pg, four, [[2, 3]]);
    const results = await manyDraws(pg, four.id, 300);
    expect(results.every((result) => fits(result, names(4)))).toBe(true);
    expect(together(results, 2, 3)).toBe(0);
    expect(together(results, 2, 4)).toBeGreaterThan(0);
  });

  it("keeps two people apart while a mark or a suggestion counts for either of them", async () => {
    const cases: [string, Pair[], Pair[], Pair[]][] = [
      ["suggested, and the first removed it", [[2, 3]], [], [[2, 3]]],
      ["suggested, and the second removed it", [[2, 3]], [], [[3, 2]]],
      ["the first marked, and the second saved that they didn't", [], [[2, 3]], [[3, 2]]],
      ["the second marked, and the first saved that they didn't", [], [[3, 2]], [[2, 3]]],
    ];
    for (const [what, suggested, marked, unmarked] of cases) {
      const four = await group(4);
      await suggest(pg, four, suggested);
      await choose(pg, four, marked);
      await choose(pg, four, unmarked, false);
      expect(together(await manyDraws(pg, four.id, 200), 2, 3), what).toBe(0);
    }
  });

  it("[draw/run-the-draw#a-choice-made-with-an-earlier-link-counts]", async () => {
    const game = await newGame(pg, ana);
    await pg`select app.save_choice(${game.juan}::uuid, ${devices.juan}::bytea, null, ${[game.vale]}::uuid[], ${[game.vale]}::uuid[])`;
    await renew(pg, app, ana, game.juan, devices.nobody);
    const results = await manyDraws(pg, game.id, 300);
    expect(results.filter((result) => result.Juan === "Vale" || result.Vale === "Juan")).toEqual([]);
    expect(results.some((result) => result.Juan === "Pedro")).toBe(true);
  });

  it("[draw/run-the-draw#chance-decides]", { timeout: LONG }, async () => {
    const [free, apart] = [await group(4), await group(4)];
    await choose(pg, apart, [[2, 3]]);
    // Chi-squared: a fair draw goes over these fewer than once in a million runs.
    for (const [of, results, limit] of [[free, 9, 42.8], [apart, 4, 30.7]] as const) {
      const times = 1800;
      const counts = new Map<string, number>();
      for (const result of await manyDraws(pg, of.id, times)) {
        const key = names(4).map((name) => result[name]).join();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      expect(counts.size).toBe(results);
      const expected = times / results;
      expect([...counts.values()].reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0)).toBeLessThan(limit);
    }
  });

  it("[draw/run-the-draw#drawn-at-the-same-time]", async () => {
    const many = [asApp(), asApp()];
    for (let round = 0; round < 10; round++) {
      const game = await group(6);
      const answers = await Promise.all(upTo(5).map((n) => drawGroup(many[n % 2]!, game)));
      expect(answers.map((answer) => answer!.answer).sort()).toEqual(["already", "already", "already", "already", "drawn"]);
      expect(fits(await pairsOf(pg, game.id), names(6))).toBe(true);
    }
    await Promise.all(many.map((sql) => sql.end()));
  });

  it("[draw/run-the-draw#after-the-delivery-date]", async () => {
    const game = await group(3);
    await pg`update app.games set delivery_date = current_date - 1 where id = ${game.id}::uuid`;
    expect(await drawGroup(app, game)).toEqual({ answer: "drawn" });
    expect(fits(await pairsOf(pg, game.id), names(3))).toBe(true);
  });

  it("is made exactly when no shuffle works, and still by chance", async () => {
    // Twelve in a ring, each open only to the two beside them: 4 results out of 479 million.
    const ring = await group(12);
    await choose(pg, ring, each(upTo(12)).filter(([one, other]) => ![1, 11].includes(other - one)));
    const results = await manyDraws(pg, ring.id, 200);
    expect(results.every((result) => fits(result, names(12)))).toBe(true);
    expect(results.every((result) => Object.entries(result).every(([giver, to]) => [1, 11].includes(Math.abs(Number(giver.slice(1)) - Number(to.slice(1))))))).toBe(true);
    expect(new Set(results.map((result) => JSON.stringify(names(12).map((name) => result[name])))).size).toBe(4);
  });

  it("of 50 people with many kept apart is made, or refused, within a second", async () => {
    const [ring, crowd] = [await group(50), await group(50)];
    await choose(pg, ring, each(upTo(50)).filter(([one, other]) => ![1, 49].includes(other - one)));
    await choose(pg, crowd, each(upTo(30).map((n) => n + 20)));
    const start = performance.now();
    expect(await drawGroup(app, ring)).toEqual({ answer: "drawn" });
    const drawn = performance.now();
    const refused = await drawGroup(app, crowd);
    const end = performance.now();
    expect(fits(await pairsOf(pg, ring.id), names(50))).toBe(true);
    expect(named(crowd, refused!.people)).toEqual(upTo(30).map((n) => n + 20));
    expect(drawn - start).toBeLessThan(1000);
    expect(end - drawn).toBeLessThan(1000);
  });
});

describe("a draw that can't be made", () => {
  it("is refused, or made, by what suggestions, marks and removals leave for each person", { timeout: LONG }, async () => {
    const seen = { drawn: 0, refused: 0 };
    for (let round = 0; round < 300; round++) {
      const count = 3 + (round % 3);
      const game = await group(count);
      const suggested = some(each(upTo(count)), 0.4);
      // Each saves about some of the others: marked, or not.
      const saved = some(bothWays(count), 0.6).map((pair) => ({ pair, marked: randomInt(3) === 0 }));
      await suggest(pg, game, suggested);
      for (const marked of [true, false]) await choose(pg, game, saved.filter((one) => one.marked === marked).map(({ pair }) => pair), marked);
      const counts = ([one, other]: Pair) => saved.find(({ pair }) => pair[0] === one && pair[1] === other)?.marked
        ?? suggested.some((pair) => pair.includes(one) && pair.includes(other));
      const apart = new Set(bothWays(count).filter(([one, other]) => counts([one, other]) || counts([other, one])).map((pair) => pair.join("-")));
      const { answer } = (await drawGroup(app, game))!;
      expect(answer).toBe(exhaustive(count, apart).length ? "short" : "drawn");
      seen[answer === "drawn" ? "drawn" : "refused"]++;
      for (const pair of Object.entries(await pairsOf(pg, game.id))) expect(apart).not.toContain(pair.join("-").replaceAll("P", ""));
    }
    expect(Math.min(seen.drawn, seen.refused)).toBeGreaterThan(30);
  });

  it("names whom an exhaustive search does, or draws when it finds a result", { timeout: LONG }, async () => {
    let impossible = 0;
    for (let round = 0; round < 300; round++) {
      const count = 3 + (round % 3);
      const game = await group(count);
      // The organizer chooses nothing here, so that what the others chose is what counts.
      const marks = some(bothWays(count).filter(([one]) => one > 1), 0.45);
      await choose(pg, game, marks);
      const apart = new Set(marks.flatMap(([one, other]) => [`${one}-${other}`, `${other}-${one}`]));
      const expected = exhaustive(count, apart);
      const answer = await drawGroup(app, game);
      const result = await pairsOf(pg, game.id);
      if (expected.length) {
        impossible++;
        expect({ answer: answer!.answer, by: answer!.by, people: named(game, answer!.people), result }).toEqual({ answer: "short", by: "everyone", people: expected, result: {} });
        expect((await stands(game)).map((row) => [row.drawn_at, row.stuck, row.named, row.left_out])).toEqual(upTo(count).map((n) => [null, true, expected.length, expected.includes(n)]));
      } else {
        expect(answer).toEqual({ answer: "drawn" });
        expect(fits(result, names(count))).toBe(true);
        expect(Object.entries(result).filter(([giver, to]) => apart.has(`${giver.slice(1)}-${to.slice(1)}`))).toEqual([]);
      }
    }
    expect(impossible).toBeGreaterThan(50);
    expect(impossible).toBeLessThan(290);
  });

  it("[draw/say-when-the-draw-can-t-be-done#a-large-group-kept-apart]", async () => {
    const ten = await group(10);
    await choose(pg, ten, each([3, 4, 5, 6, 7, 8]));
    const answer = await drawGroup(app, ten);
    expect(answer).toMatchObject({ answer: "short", by: "everyone" });
    expect(named(ten, answer!.people)).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it("gives the first names again from then on, without who left, stopped playing or came later", async () => {
    const five = await group(5);
    await choose(pg, five, [[2, 1], [2, 3], [4, 2], [5, 2]]);
    expect(await drawGroup(app, five)).toEqual({ answer: "short", by: "everyone", people: [p(five, 2)] });
    await choose(pg, five, [[2, 1], [2, 3], [4, 2], [5, 2]], false);
    await choose(pg, five, each([1, 3, 4, 5]).filter(([one]) => one > 1).concat([[3, 1], [4, 1], [5, 1]]));
    expect(await drawGroup(app, five)).toEqual({ answer: "still", named: 1, people: [p(five, 2)] });
    await pg`delete from app.members where id = ${p(five, 2)}::uuid`;
    expect(await drawGroup(app, five)).toEqual({ answer: "still", named: 1, people: [] });

    const three = await group(3);
    await choose(pg, three, [[2, 1]]);
    expect(await drawGroup(app, three)).toEqual({ answer: "short", by: "everyone", people: [p(three, 1), p(three, 2)] });
    const added = await pg`insert into app.members (game_id, name) values (${three.id}::uuid, 'P4') returning id`;
    three.people.push(added[0]!.id as string);
    await pg`update app.members set plays = false where id = ${p(three, 1)}::uuid`;
    await choose(pg, three, each([2, 3, 4]));
    expect(await drawGroup(app, three)).toEqual({ answer: "still", named: 2, people: [p(three, 2)] });
  });

  it("[draw/say-when-the-draw-can-t-be-done#made-impossible-on-purpose]", async () => {
    // Luz, invented, is the last one.
    const five = await group(5);
    await suggest(pg, five, [[1, 5], [2, 5], [3, 5], [4, 5]]);
    const first = await drawGroup(app, five);
    const before = await stands(five);
    expect(first).toEqual({ answer: "short", by: "suggestions", people: [p(five, 5)] });
    await choose(pg, five, [[2, 3]]);
    expect(await drawGroup(app, five)).toEqual(first);
    expect(await stands(five)).toEqual(before);
    expect(before[0]).toMatchObject({ stuck: true, named: null, left_out: false });
  });

  it("says the same whatever the others chose, when the organizer's part is enough", { timeout: LONG }, async () => {
    let byOrganizer = 0;
    for (let round = 0; round < 120; round++) {
      const count = 3 + (round % 3);
      const game = await group(count);
      const [pairs, marks] = [some(each(upTo(count)), 0.5), some(upTo(count).slice(1), 0.5)];
      await suggest(pg, game, pairs);
      await choose(pg, game, upTo(count).slice(1).map((n): Pair => [1, n]), false);
      await choose(pg, game, marks.map((n): Pair => [1, n]));
      const suggested = exhaustive(count, new Set(pairs.flatMap(([one, other]) => [`${one}-${other}`, `${other}-${one}`])));
      const all = exhaustive(count, new Set([...pairs, ...marks.map((n): Pair => [1, n])].flatMap(([one, other]) => [`${one}-${other}`, `${other}-${one}`])));
      if (!all.length) continue;
      for (let choice = 0; choice < 3; choice++) {
        await pg`delete from app.choices where game_id = ${game.id}::uuid and member_id <> ${p(game, 1)}::uuid`;
        await choose(pg, game, some(bothWays(count).filter(([one]) => one > 1), 0.6));
        await choose(pg, game, some(bothWays(count).filter(([one]) => one > 1), 0.3), false);
        const answer = await drawGroup(app, game);
        // Where people removed suggestions, or the organizer did, there may be a result; that draws, whatever was suggested.
        if (answer!.answer === "drawn") break;
        byOrganizer++;
        expect({ ...answer, people: named(game, answer!.people) }).toEqual(
          suggested.length ? { answer: "short", by: "suggestions", people: suggested } : { answer: "short", by: "organizer", people: all });
      }
    }
    expect(byOrganizer).toBeGreaterThan(50);
  });

  it("[draw/say-when-the-draw-can-t-be-done#trying-again-to-find-out]", { timeout: LONG }, async () => {
    // Luz, Leo and Paz, invented, are 5, 6 and 7; Juan, Vale and Pedro are 2, 3 and 4.
    const theirs = bothWays(7).filter(([one]) => [2, 3, 4].includes(one));
    for (let round = 0; round < 8; round++) {
      const seven = await group(7);
      await choose(pg, seven, [5, 6].flatMap((invented) => upTo(6).filter((n) => n !== invented).map((n): Pair => [invented, n])));
      await choose(pg, seven, some(theirs, 0.4));
      expect(await drawGroup(app, seven)).toMatchObject({ answer: "short", by: "everyone" });
      for (let change = 0; change < 8; change++) {
        await pg`delete from app.suggestions where game_id = ${seven.id}::uuid`;
        await suggest(pg, seven, some(each(upTo(7)), 0.3));
        const answers = new Set<string>();
        for (let choice = 0; choice < 4; choice++) {
          await pg`delete from app.choices where game_id = ${seven.id}::uuid and member_id in (${p(seven, 2)}::uuid, ${p(seven, 3)}::uuid, ${p(seven, 4)}::uuid)`;
          await choose(pg, seven, some(theirs, choice / 3));
          answers.add(JSON.stringify([await drawGroup(app, seven), await stands(seven)]));
        }
        expect([...answers]).toHaveLength(1);
        expect([...answers][0]).not.toContain('"drawn"');
      }
    }
  });

  it("[draw/say-when-the-draw-can-t-be-done#a-removed-suggestion]", async () => {
    const [first, second] = [await group(3), await group(3)];
    for (const game of [first, second]) {
      await suggest(pg, game, [[2, 3]]);
      await choose(pg, game, [[2, 3], [3, 2]], false);
    }
    await choose(pg, second, [[2, 1]]);
    expect(await drawGroup(app, first)).toEqual({ answer: "drawn" });
    expect(await drawGroup(app, second)).toEqual({ answer: "short", by: "suggestions", people: [p(second, 2), p(second, 3)] });
  });

  it("[draw/say-when-the-draw-can-t-be-done#the-suggestions-are-enough-without-the-organizer-s-own-choice]", async () => {
    const four = await group(4);
    await suggest(pg, four, [[1, 2], [2, 3], [2, 4]]);
    await choose(pg, four, [[1, 3]]);
    expect(await drawGroup(app, four)).toEqual({ answer: "short", by: "suggestions", people: [p(four, 2)] });
  });

  it("goes by the organizer's own marks when the suggestions aren't enough", async () => {
    const three = await group(3);
    await choose(pg, three, [[1, 2]]);
    const answer = { answer: "short", by: "organizer", people: [p(three, 1), p(three, 2)] };
    expect(await drawGroup(app, three)).toEqual(answer);
    expect(await drawGroup(app, three)).toEqual(answer);
    expect((await stands(three))[0]).toMatchObject({ stuck: true, named: null, left_out: false });
  });

  it("[draw/say-when-the-draw-can-t-be-done#a-game-arranged-to-ask-about-two-people]", async () => {
    // Luz and Leo, invented, are 5 and 6, and leave Juan (2) and Vale (3) only each other.
    const [asked, control] = [await group(6), await group(6)];
    for (const game of [asked, control]) await choose(pg, game, [[5, 6], [5, 2], [5, 3], [6, 5], [6, 2], [6, 3]]);
    await choose(pg, asked, [[2, 3]]);
    expect(await drawGroup(app, asked)).toMatchObject({ answer: "short", by: "everyone" });
    expect(await pairsOf(pg, asked.id)).toEqual({});
    expect(await drawGroup(app, control)).toEqual({ answer: "drawn" });
    expect(await pairsOf(pg, control.id)).toMatchObject({ P2: "P3", P3: "P2" });
  });
});

describe("a draw with the organizer's own list", () => {
  const stuck = (game: Group) => pg`update app.games set stuck = true where id = ${game.id}::uuid`;

  it("needs an ordinary draw that couldn't be made, whatever changed since", async () => {
    const three = await group(3);
    await choose(pg, three, [[2, 3]]);
    expect(await drawGroup(app, three, true)).toEqual({ answer: "untried" });
    expect((await stands(three))[0]).toMatchObject({ drawn_at: null, stuck: false });
    expect(await drawGroup(app, three)).toMatchObject({ answer: "short" });
    await choose(pg, three, [[2, 3]], false);
    expect(await drawGroup(app, three, true)).toEqual({ answer: "drawn" });
    expect((await stands(three))[0]).toMatchObject({ drawn_at: expect.any(Date), own_list: true });
  });

  it("[draw/draw-with-the-organizer-s-own-list#only-the-list-counts]", async () => {
    const four = await group(4);
    await stuck(four);
    await choose(pg, four, [[1, 4], [2, 4], [3, 4]]);
    await suggest(pg, four, [[2, 3]]);
    await choose(pg, four, [[2, 3], [3, 2]], false);
    const results = await manyDraws(pg, four.id, 300, true);
    expect(results.every((result) => fits(result, names(4)))).toBe(true);
    expect(together(results, 2, 3)).toBe(0);
    // Pedro was marked by all three, and is given to by either of the two he can be drawn with.
    expect(new Set(results.map((result) => Object.keys(result).find((giver) => result[giver] === "P4")))).toEqual(new Set(["P2", "P3"]));
  });

  it("[draw/draw-with-the-organizer-s-own-list#the-list-changed-in-another-tab]", async () => {
    const four = await group(4);
    await stuck(four);
    await suggest(pg, four, [[2, 3]]);
    expect(together(await manyDraws(pg, four.id, 100, true), 2, 3)).toBe(0);
    // A request to draw holds no list, so this is what the page opened before sends too.
    await asAccount(app, ana, (tx) => tx`delete from app.suggestions where game_id = ${four.id}::uuid`);
    expect(together(await manyDraws(pg, four.id, 100, true), 2, 3)).toBeGreaterThan(0);
  });

  it("names people by the list alone each time, and stores nothing", async () => {
    const three = await group(3);
    await stuck(three);
    await suggest(pg, three, [[2, 3]]);
    const before = await stands(three);
    const answer = { answer: "short", by: "suggestions", people: [p(three, 2), p(three, 3)] };
    expect(await drawGroup(app, three, true)).toEqual(answer);
    await choose(pg, three, [[2, 1], [3, 1]]);
    expect(await drawGroup(app, three, true)).toEqual(answer);
    expect(await stands(three)).toEqual(before);
  });
});
