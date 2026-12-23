// What the server logs when saving a text or a choice fails (profiles-and-exclusions, task
// 4.3): the step and the database's code, and nothing of what the person wrote or chose.
import { createHash, randomBytes } from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { admin } from "../support/db";
import { newAccount } from "../support/db-game";

const secret = randomBytes(32).toString("base64url");
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (name === "__Host-device" ? { value: secret } : undefined) }) }));

const pg = admin();
let account: string;
let juan: string;
let vale: string;

beforeAll(async () => {
  account = await newAccount(pg);
  const [game] = await pg`insert into app.games (organizer_id, name, delivery_date) values (${account}::uuid, 'Juego Secreto', current_date + 30) returning id`;
  await pg`insert into app.members (game_id, name, organizer) values (${game!.id}::uuid, 'Ana Secreta', true)`;
  const person = async (name: string) => (await pg`insert into app.members (game_id, name) values (${game!.id}::uuid, ${name}) returning id`)[0]!.id as string;
  [juan, vale] = [await person("Juan Secreto"), await person("Vale Secreta")];
  await pg`insert into app.links (member_id, device_hash) values (${juan}::uuid, ${createHash("sha256").update(secret).digest()}::bytea)`;
});
afterEach(async () => {
  for (const table of ["profiles", "choices"]) await pg.unsafe(`drop trigger if exists person_test_fail on app.${table}`);
  await pg.unsafe("drop function if exists app.person_test_fail()");
});
afterAll(async () => {
  await pg`delete from app.games where organizer_id = ${account}::uuid`;
  await pg`delete from app.accounts where id = ${account}::uuid`;
  await pg.end();
});

/** What is logged while the database fails as it writes a row, with a message that holds it. */
async function logged(table: string, run: () => Promise<unknown>): Promise<{ text: string; answer: unknown }> {
  await pg.unsafe("create function app.person_test_fail() returns trigger language plpgsql as $$ begin raise exception 'broken' using detail = new::text || ' of Juan Secreto'; end $$");
  // Only for this person, since other tests may use the table.
  await pg.unsafe(`create trigger person_test_fail before insert or update on app.${table} for each row when (new.member_id = '${juan}') execute function app.person_test_fail()`);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const answer = await run();
    return { text: JSON.stringify(log.mock.calls), answer };
  } finally {
    log.mockRestore();
  }
}

it("[profiles/failures-with-a-profile#what-the-log-says]", async () => {
  const { writeAbout } = await import("@/app/_person/actions");
  const form = new FormData();
  form.set("home", `/play/${juan}`);
  form.set("about", "Soy alérgico al maní");
  const { text, answer } = await logged("profiles", () => writeAbout({ typed: "", length: null }, form));
  expect(answer).toMatchObject({ failed: true, typed: "Soy alérgico al maní" });
  expect(text).toContain("person: saving a text failed");
  expect(text).toContain("P0001");
  for (const hidden of ["alérgico", "Secret", juan, secret]) expect(text, hidden).not.toContain(hidden);
});

it("[exclusions/failures-with-exclusions#what-the-log-says-about-a-choice]", async () => {
  const { choose } = await import("@/app/_person/actions");
  const form = new FormData();
  form.set("home", `/play/${juan}`);
  form.append("listed", vale);
  form.append("marked", vale);
  const { text, answer } = await logged("choices", () => choose({ sent: null, problem: null }, form));
  expect(answer).toMatchObject({ problem: "failed" });
  expect(text).toContain("person: saving a choice failed");
  expect(text).toContain("P0001");
  for (const hidden of ["Secret", juan, vale, secret]) expect(text, hidden).not.toContain(hidden);
});
