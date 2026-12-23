// How long to keep a game, when it changes (data-retention, task 2.2). With a fixed today,
// since some dates, such as 31 December, are never a month after another. See the design, "The form".
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { db } from "@/server/db";
import { createGame, editGame, findGame, listGames } from "@/server/games";
import { admin } from "../support/db";
import { newAccount } from "../support/db-game";

const pg = admin();
const TODAY = "2027-01-27";
let ana: string;

beforeAll(async () => { ana = await newAccount(pg); });
beforeEach(() => pg`delete from app.games where organizer_id = ${ana}::uuid`);
afterAll(async () => {
  await pg`delete from app.games where organizer_id = ${ana}::uuid`;
  await pg`delete from app.accounts where id = ${ana}::uuid`;
  await Promise.all([pg.end(), db().end()]);
});

const newGame = async (date: string, keepMonths = 12) =>
  (await createGame(ana, { name: "Navidad", you: "Ana", date, budgetMin: null, budgetMax: null, plays: true, keepMonths }))!;
const change = (id: string, date: string, keep: string, name = "Navidad") => editGame(ana, id, { name, you: "Ana", date, from: "", to: "", plays: true, keep }, TODAY);

it("[games/edit-the-game-s-details#a-time-that-ends-tomorrow]", async () => {
  const [tomorrow, dayAfter] = [await newGame("2026-12-28"), await newGame("2026-12-29")];
  expect(await change(tomorrow, "2026-12-28", "1")).toEqual({ ok: false, errors: { keep: "soon" } });
  expect(await findGame(ana, tomorrow)).toMatchObject({ keepMonths: 12, deleteOn: "2027-12-28" });
  expect(await change(dayAfter, "2026-12-29", "1")).toEqual({ ok: true });
  expect(await findGame(ana, dayAfter)).toMatchObject({ keepMonths: 1, deleteOn: "2027-01-29" });
});

it("a time that isn't changed is accepted, and a new delivery date counts for a new time", async () => {
  const due = await newGame("2026-12-27", 1);
  expect(await change(due, "2026-12-27", "1", "Otro nombre")).toEqual({ ok: true });
  const past = await newGame("2026-11-01");
  expect(await change(past, TODAY, "1")).toEqual({ ok: true });
  expect((await listGames(ana, TODAY)).map((game) => game.deleteOn).sort()).toEqual(["2027-01-27", "2027-02-27"]);
});

it("a time that would delete it at once is told with whatever else is wrong", async () => {
  const past = await newGame("2026-11-01");
  expect(await change(past, "2026-11-01", "1", "")).toEqual({ ok: false, errors: { name: "missing", keep: "soon" } });
  expect(await change(past, "mañana", "1")).toEqual({ ok: false, errors: { date: "range" } });
});
