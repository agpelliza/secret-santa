// For tests about what is deleted and when (data-retention).
import type { APIRequestContext } from "@playwright/test";
import type { Sql } from "postgres";
import { inDays } from "./dates";
import { devices, type Game } from "./db-game";

/** Moves a game so that it is due on a date, by the shortest time to keep it. */
export async function dueOn(pg: Sql, game: string, date: string) {
  // A month before, unless adding the month back gives another day.
  await pg`update app.games set keep_months = 1, delivery_date = (${date}::date - interval '1 month')::date where id = ${game}::uuid`;
  const [row] = await pg`select to_char(delete_on, 'YYYY-MM-DD') as due from app.games where id = ${game}::uuid`;
  if (row!.due === date) return;
  // No date plus a month gives, for example, 31 December; a year does.
  await pg`update app.games set keep_months = 12, delivery_date = (${date}::date - interval '1 year')::date where id = ${game}::uuid`;
  const [again] = await pg`select to_char(delete_on, 'YYYY-MM-DD') as due from app.games where id = ${game}::uuid`;
  if (again!.due !== date) throw new Error(`no delivery date is due on ${date}`);
}

/** Moves an account's last use some days back. */
export const unusedFor = (pg: Sql, account: string, days: number) => pg`update app.accounts set last_used_on = ${inDays(-days)} where id = ${account}::uuid`;

/** Draws a game by hand and gives everyone in it one of everything the app stores. */
export async function fill(pg: Sql, game: Game) {
  const ring = [game.ana, game.juan, game.vale, game.pedro];
  await pg`insert into app.profiles (member_id, about) select id, 'Me gusta leer' from unnest(${ring}::uuid[]) as p (id)`;
  await pg`insert into app.wishes (member_id, id, title) select id, gen_random_uuid(), 'Un libro' from unnest(${ring}::uuid[]) as p (id)`;
  await pg`insert into app.choices (game_id, member_id, other_id, marked) select ${game.id}::uuid, a, b, false from unnest(${ring}::uuid[]) as p (a), unnest(${ring}::uuid[]) as q (b) where a <> b`;
  await pg`insert into app.suggestions (game_id, one_id, other_id) values (${game.id}::uuid, ${game.ana}::uuid, ${game.vale}::uuid)`;
  await pg`insert into secret.pairs (game_id, giver_id, recipient_id)
    select ${game.id}::uuid, giver, recipient from unnest(${ring}::uuid[], ${[...ring.slice(1), ring[0]!]}::uuid[]) as pair (giver, recipient)`;
  await pg`update app.games set drawn_at = now() where id = ${game.id}::uuid`;
  await pg`select app.reveal(${game.juan}::uuid, ${devices.juan}::bytea, null)`;
}

/** The ids of a game, of everyone in it and of their links. */
export const idsOf = async (pg: Sql, game: string): Promise<string[]> =>
  (await pg`select ${game}::uuid as id union select id from app.members where game_id = ${game}::uuid
    union select l.id from app.links l join app.members m on m.id = l.member_id where m.game_id = ${game}::uuid`).map((row) => row.id as string);

/** The app's tables that have any of some texts in any column. It asks the database which tables there are, so a later one counts too. */
export async function tablesWith(pg: Sql, texts: string[]): Promise<string[]> {
  const tables = await pg`select format('%I.%I', n.nspname, c.relname) as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('app', 'secret') and c.relkind in ('r', 'p') order by 1`;
  const found: string[] = [];
  for (const { name } of tables) {
    const rows = await pg.unsafe(`select 1 from ${name as string} t where t::text like any ($1::text[]) limit 1`, [texts.map((text) => `%${text}%`)]);
    if (rows.length) found.push(name as string);
  }
  return found;
}

/** Makes the database wait a moment before the first row of a table that a transaction changes, so that something else can come in between. */
export async function slowed<T>(pg: Sql, when: string, run: () => Promise<T>): Promise<T> {
  await pg.unsafe(`create function secret.slowed() returns trigger language plpgsql as $$ begin
      if coalesce(current_setting('test.slowed', true), '') = '' then
        perform set_config('test.slowed', 'yes', true);
        perform pg_sleep(0.6);
      end if;
      return coalesce(new, old);
    end $$;
    create trigger slowed ${when} for each row execute function secret.slowed()`);
  try {
    return await run();
  } finally {
    await pg.unsafe("drop function secret.slowed() cascade");
  }
}
/** Makes the database refuse a change, such as "before delete on secret.pairs", with the row in its words, as real errors do. */
export async function failing<T>(pg: Sql, when: string, run: () => Promise<T>): Promise<T> {
  await pg.unsafe(`create function secret.failing() returns trigger language plpgsql as $$ begin raise exception 'broken' using detail = old::text; end $$;
    create trigger failing ${when} for each row execute function secret.failing()`);
  try {
    return await run();
  } finally {
    await pg.unsafe("drop function secret.failing() cascade");
  }
}
export const moment = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

/** Calls the daily cleanup's address, by default as its host does. */
export const callDaily = (request: APIRequestContext, authorization: string | null = `Bearer ${process.env.CRON_SECRET}`, path = "/api/daily") =>
  request.get(path, { headers: authorization === null ? {} : { Authorization: authorization } });
