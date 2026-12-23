// What the server logs when a change to a game fails (create-game, task 6.2): enough to
// find the cause, and never the names in it.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { orFailed } from "@/server/or-failed";
import { admin, unique } from "../support/db";

const pg = admin();
const account = randomUUID();
let game: string;

beforeAll(async () => {
  await pg`insert into app.accounts (id, auth_user_id, email) values (${account}::uuid, ${randomUUID()}::uuid, ${`log-${unique()}@example.com`})`;
  const [row] = await pg`insert into app.games (organizer_id, name, delivery_date) values (${account}::uuid, 'Navidad', current_date + 30) returning id`;
  game = row!.id as string;
});
afterAll(async () => {
  await pg`delete from app.games where id = ${game}::uuid`;
  await pg`delete from app.accounts where id = ${account}::uuid`;
  await pg.end();
});

it.each([
  ["a repeated name", () => pg`insert into app.members (game_id, name) values (${game}::uuid, 'Nombre Secreto'), (${game}::uuid, 'Nombre Secreto')`, "23505"],
  ["a refused name", () => pg`insert into app.members (game_id, name) values (${game}::uuid, ${"Nombre Secreto ".repeat(9)})`, "23514"],
])("logs the step and the error's code for %s, and not the name", async (_what, fail, code) => {
  const error = await fail().then(() => null, (reason: unknown) => reason);
  expect(JSON.stringify(error)).toMatch(/nombre secreto/i);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    // What every action runs its work in.
    expect(await orFailed("games: adding people", "failed", () => Promise.reject(error))).toBe("failed");
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("games: adding people failed");
    expect(logged).toContain(code);
    expect(logged).not.toMatch(/secreto/i);
  } finally {
    log.mockRestore();
  }
});
