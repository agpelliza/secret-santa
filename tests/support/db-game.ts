// Two organizers with a game each, for database tests: Ana's, with Juan, Vale and Pedro in
// it, and another account's, with people of the same names. Each person's device holds their link.
import { randomBytes, randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import { asAccount, unique } from "./db";

export type Game = { account: string; id: string; ana: string; juan: string; vale: string; pedro: string };
export const devices = { juan: randomBytes(32), vale: randomBytes(32), pedro: randomBytes(32), nobody: randomBytes(32) };

export async function newAccount(pg: Sql): Promise<string> {
  const id = randomUUID();
  await pg`insert into app.accounts (id, auth_user_id, email) values (${id}::uuid, ${randomUUID()}::uuid, ${`db-game-${unique()}@example.com`})`;
  return id;
}

export async function newPerson(pg: Sql, game: string, name: string, device?: Buffer): Promise<string> {
  const [person] = await pg`insert into app.members (game_id, name) values (${game}::uuid, ${name}) returning id`;
  await pg`insert into app.links (member_id, device_hash) values (${person!.id}::uuid, ${device ?? null}::bytea)`;
  return person!.id as string;
}

/** held: whether the people's devices are the known ones. */
export async function newGame(pg: Sql, account: string, held = true): Promise<Game> {
  const [game] = await pg`insert into app.games (organizer_id, name, delivery_date) values (${account}::uuid, 'Navidad', '2026-12-24') returning id`;
  const id = game!.id as string;
  const [ana] = await pg`insert into app.members (game_id, name, organizer) values (${id}::uuid, 'Ana', true) returning id`;
  const person = (name: string, device: Buffer) => newPerson(pg, id, name, held ? device : randomBytes(32));
  return { account, id, ana: ana!.id as string, juan: await person("Juan", devices.juan), vale: await person("Vale", devices.vale), pedro: await person("Pedro", devices.pedro) };
}

export const plays = (pg: Sql, member: string, yes: boolean) => pg`update app.members set plays = ${yes} where id = ${member}::uuid`;

/** A new link for someone, made as the server does, and confirmed by a device. */
export async function renew(pg: Sql, app: Sql, account: string, member: string, device: Buffer) {
  await asAccount(app, account, async (tx) => {
    await tx`delete from app.links where member_id = ${member}::uuid`;
    await tx`insert into app.links (member_id, renewed) values (${member}::uuid, true)`;
  });
  await pg`update app.links set device_hash = ${device}::bytea where member_id = ${member}::uuid`;
}

/**
 * Starts something that must wait for the game's lock, makes a change once it waits, and
 * returns its answer. `query` is a piece of its text, to see that it waits.
 */
export async function overtaken<T>(pg: Sql, game: string, query: string, start: () => Promise<T>, change: (tx: Sql) => Promise<unknown>): Promise<T> {
  let answer!: Promise<T>;
  await pg.begin(async (tx) => {
    await tx`select 1 from app.games where id = ${game}::uuid for update`;
    answer = start();
    answer.catch(() => {});
    for (let tries = 0; ; tries++) {
      const [waiting] = await pg`select 1 from pg_stat_activity where wait_event_type = 'Lock' and query like ${`%${query}%`} and pid <> pg_backend_pid()`;
      if (waiting) break;
      if (tries === 200) throw new Error(`${query} didn't wait for the game's lock`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    await change(tx as unknown as Sql);
  });
  return answer;
}
