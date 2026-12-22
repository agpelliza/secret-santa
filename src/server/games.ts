// Games and the people in them, read and changed as the account that asks. Row-level
// security keeps every query here to the games it organizes, so someone else's game is
// simply not there.
import type { TransactionSql } from "postgres";
import type { FieldErrors, GameValues, readGameForm } from "@/domain/game-form";
import { checkList, tidyName, type ListCheck } from "@/domain/names";
import { withAccount } from "./db";

export const GAMES_MAX = 20;

export type GameSummary = { id: string; name: string; date: string };
export type Person = { id: string; name: string; organizer: boolean; plays: boolean };
export type Game = GameSummary & { budgetMin: number | null; budgetMax: number | null; people: Person[] };

/** Whether a text from an address or a form can be an id at all. */
export const isId = (text: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(text);

/** The games an account organizes: from today on, the nearest first; then the past ones, the latest first. */
export function listGames(accountId: string, today: string): Promise<GameSummary[]> {
  return withAccount(accountId, (tx) => tx<GameSummary[]>`
    select id, name, to_char(delivery_date, 'YYYY-MM-DD') as date from app.games
    order by delivery_date < ${today}::date,
             case when delivery_date >= ${today}::date then delivery_date end,
             delivery_date desc, created_at desc`);
}

/** A game with everyone in it, the organizer first, or null if this account has no such game. */
export async function findGame(accountId: string, id: string): Promise<Game | null> {
  if (!isId(id)) return null;
  return withAccount(accountId, async (tx) => {
    const [game] = await tx<Omit<Game, "people">[]>`
      select id, name, to_char(delivery_date, 'YYYY-MM-DD') as date, budget_min as "budgetMin", budget_max as "budgetMax"
      from app.games where id = ${id}::uuid`;
    return game ? { ...game, people: await peopleIn(tx, id) } : null;
  });
}

const peopleIn = (tx: TransactionSql, gameId: string) => tx<Person[]>`
  select id, name, organizer, plays from app.members where game_id = ${gameId}::uuid order by organizer desc, position`;

/** Creates a game with its organizer in it, and returns its id, or null if the account has too many. */
export function createGame(accountId: string, values: GameValues): Promise<string | null> {
  return withAccount(accountId, async (tx) => {
    // Requests from one account queue here, so the count below can't be out of date.
    await tx`select pg_advisory_xact_lock(hashtextextended(${`games of ${accountId}`}, 0))`;
    const [mine] = await tx`select count(*)::int as games from app.games`;
    if (mine!.games >= GAMES_MAX) return null;
    const [game] = await tx`
      insert into app.games (organizer_id, name, delivery_date, budget_min, budget_max)
      values (${accountId}::uuid, ${values.name}, ${values.date}::text::date, ${values.budgetMin}::int, ${values.budgetMax}::int) returning id`;
    await tx`insert into app.members (game_id, name, organizer, plays) values (${game!.id}::uuid, ${values.you}, true, ${values.plays})`;
    return game!.id as string;
  });
}

/**
 * Locks a game until the transaction ends, so changes to it happen one at a time. Answers
 * its saved date, or null if this account has no such game.
 */
async function lockGame(tx: TransactionSql, id: string): Promise<string | null> {
  const [game] = await tx`select to_char(delivery_date, 'YYYY-MM-DD') as date from app.games where id = ${id}::uuid for update`;
  return (game?.date as string | undefined) ?? null;
}

/** Runs a change to a game while it is locked, or answers null if this account has no such game. */
async function changing<T>(accountId: string, id: string, change: (tx: TransactionSql, savedDate: string) => Promise<T>): Promise<T | null> {
  if (!isId(id)) return null;
  return withAccount(accountId, async (tx) => {
    const savedDate = await lockGame(tx, id);
    return savedDate === null ? null : change(tx, savedDate);
  });
}

/** Saves a game's details, read by `read` given the date it has now. */
export const editGame = (accountId: string, id: string, read: (savedDate: string) => ReturnType<typeof readGameForm>) =>
  changing(accountId, id, async (tx, savedDate): Promise<{ ok: true } | { ok: false; errors: FieldErrors }> => {
    const form = read(savedDate);
    const errors: FieldErrors = form.ok ? {} : form.errors;
    if (!errors.you) {
      const [used] = await tx`select 1 from app.members
        where game_id = ${id}::uuid and not organizer and lower(name) = lower(${tidyName(form.typed.you)})`;
      if (used) errors.you = "repeated";
    }
    if (!form.ok || errors.you) return { ok: false, errors };
    const { name, you, date, budgetMin, budgetMax, plays } = form.values;
    await tx`update app.games set name = ${name}, delivery_date = ${date}::text::date, budget_min = ${budgetMin}::int, budget_max = ${budgetMax}::int
      where id = ${id}::uuid`;
    await tx`update app.members set name = ${you}, plays = ${plays} where game_id = ${id}::uuid and organizer`;
    return { ok: true };
  });

/** Adds a list of people to a game: all of them but the repeated ones, or nobody. */
export const addPeople = (accountId: string, id: string, list: string) =>
  changing(accountId, id, async (tx): Promise<{ ok: true; added: number; skipped: number } | Extract<ListCheck, { ok: false }>> => {
    // The game is locked, so nobody else can add people between this check and the insert.
    const taken = (await peopleIn(tx, id)).map((person) => person.name);
    const check = checkList(list, taken);
    if (!check.ok) return check;
    const added = await tx`
      insert into app.members (game_id, name)
      select ${id}::uuid, name from unnest(${check.names}::text[]) with ordinality as list (name, place) order by place
      on conflict do nothing returning id`;
    // Postgres has the last word on which names are the same.
    if (!added.length) return { ok: false, error: "repeated" };
    return { ok: true, added: added.length, skipped: check.skipped + check.names.length - added.length };
  });

/** Removes someone but the organizer, and answers their name, or no name if they weren't there. */
export const removePerson = (accountId: string, id: string, personId: string) =>
  changing(accountId, id, async (tx): Promise<{ name: string | null }> => {
    if (!isId(personId)) return { name: null };
    const [person] = await tx`delete from app.members where id = ${personId}::uuid and game_id = ${id}::uuid and not organizer returning name`;
    return { name: (person?.name as string | undefined) ?? null };
  });
