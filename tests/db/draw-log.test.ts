// What the server logs when drawing, or showing who someone gives to, fails (draw-and-reveal,
// task 3.4): the step and the database's code, and nobody's name or id.
import { createHash, randomBytes } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { admin } from "../support/db";
import { newAccount } from "../support/db-game";

const secret = randomBytes(32).toString("base64url");
const session = randomBytes(32).toString("base64url");
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => ({ "__Host-device": { value: secret }, "__Host-session": { value: session } })[name], has: () => true }),
}));

const pg = admin();
let account: string;
let game: string;
let people: string[];

beforeAll(async () => {
  account = await newAccount(pg);
  const [row] = await pg`insert into app.games (organizer_id, name, delivery_date) values (${account}::uuid, 'Juego Secreto', current_date + 30) returning id`;
  game = row!.id as string;
  people = (await pg`insert into app.members (game_id, name, organizer) values (${game}::uuid, 'Ana Secreta', true), (${game}::uuid, 'Juan Secreto', false), (${game}::uuid, 'Vale Secreta', false) returning id`).map((one) => one.id as string);
  const hash = (value: string) => createHash("sha256").update(value).digest();
  await pg`insert into app.links (member_id, device_hash) values (${people[1]!}::uuid, ${hash(secret)}::bytea)`;
  await pg`insert into app.sessions (secret_hash, account_id) values (${hash(session)}::bytea, ${account}::uuid)`;
});
afterAll(async () => {
  await pg`delete from app.games where organizer_id = ${account}::uuid`;
  await pg`delete from app.accounts where id = ${account}::uuid`;
  await Promise.all([pg.end(), db().end()]);
});

/** What is logged while the database fails as it writes a row, with a message that holds it. */
async function logged(table: string, run: () => Promise<unknown>): Promise<{ text: string; answer: unknown }> {
  await pg.unsafe("create function secret.draw_log_fail() returns trigger language plpgsql as $$ begin raise exception 'broken' using detail = new::text || ' of Juan Secreto'; end $$");
  await pg.unsafe(`create trigger draw_log_fail before insert on secret.${table} for each row execute function secret.draw_log_fail()`);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const answer = await run();
    return { text: JSON.stringify(log.mock.calls), answer };
  } finally {
    log.mockRestore();
    await pg.unsafe("drop function secret.draw_log_fail() cascade");
  }
}
const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

it("[draw/nobody-sees-anyone-else-s#what-the-log-says-about-a-draw]", async () => {
  const { draw } = await import("@/app/games/[id]/draw/actions");
  const { reveal } = await import("@/app/_person/actions");
  const drawing = await logged("pairs", () => draw({ refusal: null, failed: false }, formOf({ game })));
  expect(drawing.answer).toMatchObject({ failed: true });
  expect(drawing.text).toContain("draw: drawing failed: P0001 broken");
  await pg`insert into secret.pairs (game_id, giver_id, recipient_id) values (${game}::uuid, ${people[1]!}::uuid, ${people[2]!}::uuid)`;
  await pg`update app.games set drawn_at = now() where id = ${game}::uuid`;
  const revealing = await logged("seen", () => reveal({ person: null, failed: false }, formOf({ home: `/play/${people[1]}` })));
  expect(revealing.answer).toMatchObject({ failed: true, person: null });
  expect(revealing.text).toContain("person: revealing failed: P0001 broken");
  for (const text of [drawing.text, revealing.text]) {
    for (const hidden of ["Secret", "Juan", ...people, account, secret, session]) expect(text, hidden).not.toContain(hidden);
  }
});
