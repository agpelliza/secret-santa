// Groups to draw, for database tests. People are called P1, P2 and so on in the list's
// order; P1 organizes. Pairs are written with their numbers.
import type { Sql } from "postgres";

export type Group = { id: string; account: string; people: string[] };
export type Pair = [number, number];
/** What a draw answers. */
export type Answer = { answer: string; by?: string; named?: number; people?: string[] };

/** The person with a number. */
export const p = (group: Group, number: number) => group.people[number - 1]!;

export async function newGroup(pg: Sql, account: string, count: number, organizerPlays = true): Promise<Group> {
  const [game] = await pg`insert into app.games (organizer_id, name, delivery_date) values (${account}::uuid, 'Navidad', current_date + 30) returning id`;
  const id = game!.id as string;
  const people = await pg`insert into app.members (game_id, name, organizer, plays)
    select ${id}::uuid, 'P' || n, n = 1, n > 1 or ${organizerPlays} from generate_series(1, ${count}::int) n order by n returning id`;
  await pg`insert into app.links (member_id) select id from app.members where game_id = ${id}::uuid and not organizer`;
  return { id, account, people: people.map((person) => person.id as string) };
}

const columns = (group: Group, pairs: Pair[]) => [pairs.map(([one]) => p(group, one)), pairs.map(([, other]) => p(group, other))] as const;

/** Stores that the first of each pair marked the second, or decided not to. */
export async function choose(pg: Sql, group: Group, pairs: Pair[], marked = true) {
  const [ones, others] = columns(group, pairs);
  await pg`insert into app.choices (game_id, member_id, other_id, marked)
    select ${group.id}::uuid, one, other, ${marked} from unnest(${ones}::uuid[], ${others}::uuid[]) as pair (one, other)
    on conflict (member_id, other_id) do update set marked = excluded.marked`;
}

export async function suggest(pg: Sql, group: Group, pairs: Pair[]) {
  const [ones, others] = columns(group, pairs);
  await pg`insert into app.suggestions (game_id, one_id, other_id)
    select ${group.id}::uuid, one, other from unnest(${ones}::uuid[], ${others}::uuid[]) as pair (one, other)`;
}

/** Everyone in a list, each with each. */
export const each = (numbers: number[]): Pair[] => numbers.flatMap((one, i) => numbers.slice(i + 1).map((other): Pair => [one, other]));
export const upTo = (count: number) => Array.from({ length: count }, (_, i) => i + 1);

export const draw = async (sql: Sql, game: string, account: string | null, own = false) =>
  (await sql`select app.draw(${game}::uuid, ${account}::uuid, ${own}) as answer`)[0]!.answer as Answer | null;
export const drawGroup = (sql: Sql, group: Group, own = false) => draw(sql, group.id, group.account, own);

/** Who gives to whom, by name. */
export const pairsOf = async (pg: Sql, game: string): Promise<Record<string, string>> =>
  Object.fromEntries((await pg`select g.name as giver, r.name as recipient from secret.pairs x
    join app.members g on g.id = x.giver_id join app.members r on r.id = x.recipient_id
    where x.game_id = ${game}::uuid order by g.position`).map((row) => [row.giver, row.recipient]));

/** Draws a game many times over, undoing each draw, and answers each result as {P1: "P2", …}. */
export async function manyDraws(pg: Sql, game: string, times: number, own = false): Promise<Record<string, string>[]> {
  // A few at a time: Postgres can't clean up after undone draws until a transaction ends.
  const results = await someDraws(pg, game, Math.min(times, 200), own);
  return times > 200 ? [...results, ...(await manyDraws(pg, game, times - 200, own))] : results;
}

const someDraws = (pg: Sql, game: string, times: number, own: boolean) =>
  pg.begin(async (tx) => {
    await tx.unsafe(`create or replace function pg_temp.many_draws(p_game uuid, p_times int, p_own boolean) returns setof jsonb language plpgsql as $$
      declare v_account uuid := (select organizer_id from app.games where id = p_game); v_answer jsonb; begin
        for i in 1..p_times loop
          v_answer := app.draw(p_game, v_account, p_own);
          if v_answer->>'answer' <> 'drawn' then raise exception 'not drawn: %', v_answer; end if;
          return next (select jsonb_object_agg(g.name, r.name) from secret.pairs x
            join app.members g on g.id = x.giver_id join app.members r on r.id = x.recipient_id where x.game_id = p_game);
          delete from secret.pairs where game_id = p_game;
          update app.games set drawn_at = null, own_list = false where id = p_game;
        end loop; end $$`);
    return (await tx`select pg_temp.many_draws(${game}::uuid, ${times}::int, ${own}) as result`).map((row) => row.result as Record<string, string>);
  }) as Promise<Record<string, string>[]>;

/** The result says that each of these people gives to one of the others, and receives from one. */
export const fits = (result: Record<string, string>, names: string[]) =>
  JSON.stringify(Object.keys(result).sort()) === JSON.stringify([...names].sort()) &&
  JSON.stringify(Object.values(result).sort()) === JSON.stringify([...names].sort()) &&
  Object.entries(result).every(([giver, recipient]) => giver !== recipient);
