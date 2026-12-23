// What the server logs when a link fails (join-by-link, task 6.2): the step and the
// database's code, and neither the link nor anyone's name.
import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, expect, it, vi } from "vitest";
import { admin, unique } from "../support/db";

const secret = randomBytes(32).toString("base64url");
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (name === "__Host-device" ? { value: secret } : undefined) }) }));

const pg = admin();
const account = randomUUID();

afterAll(async () => {
  await pg`delete from app.games where organizer_id = ${account}::uuid`;
  await pg`delete from app.accounts where id = ${account}::uuid`;
  await pg.end();
});

it("[personal-links/links-stay-private#a-failure-is-logged]", async () => {
  await pg`insert into app.accounts (id, auth_user_id, email) values (${account}::uuid, ${randomUUID()}::uuid, ${`links-log-${unique()}@example.com`})`;
  const [game] = await pg`insert into app.games (organizer_id, name, delivery_date) values (${account}::uuid, 'Juego Secreto', current_date + 30) returning id`;
  const [person] = await pg`insert into app.members (game_id, name) values (${game!.id}::uuid, 'Nombre Secreto') returning id`;
  const link = (await pg`insert into app.links (member_id) values (${person!.id}::uuid) returning id`)[0]!.id as string;
  const { linkToken } = await import("@/server/link-token");
  const { confirm } = await import("@/app/(links)/actions");
  const token = linkToken(link);
  const form = new FormData();
  form.set("link", token);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  // The database fails while it writes the link, and its message holds what it was writing.
  await pg.unsafe("create function app.links_test_fail() returns trigger language plpgsql as $$ begin raise exception 'broken' using detail = 'link ' || new.id || ' of Nombre Secreto'; end $$");
  // Only for this link, since other tests use the table at the same time.
  await pg.unsafe(`create trigger links_test_fail before update on app.links for each row when (new.id = '${link}') execute function app.links_test_fail()`);
  try {
    expect(await confirm({ notice: null }, form)).toEqual({ notice: "failed" });
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("links: confirming failed");
    expect(logged).toContain("P0001");
    for (const hidden of [token, link, link.replaceAll("-", ""), secret, "Secreto"]) expect(logged, hidden).not.toContain(hidden);
  } finally {
    await pg.unsafe("drop trigger links_test_fail on app.links");
    await pg.unsafe("drop function app.links_test_fail()");
    log.mockRestore();
  }
  expect(await pg`select used from app.links where id = ${link}::uuid`).toMatchObject([{ used: false }]);
});
