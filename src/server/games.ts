// Games and the people in them, read and changed as the account that asks. Row-level
// security keeps every query here to the games it organizes, so someone else's game is
// simply not there.
import type { TransactionSql } from "postgres";
import { readGameForm, type FieldErrors, type GameValues, type Typed } from "@/domain/game-form";
import { checkList, tidyName, type ListCheck } from "@/domain/names";
import { withAccount } from "./db";
import { isId } from "./ids";

export const GAMES_MAX = 20;

/** deleteOn: the day it is deleted, with everything in it. */
export type GameSummary = { id: string; name: string; date: string; deleteOn: string };
/** Where a person's link stands. */
export type Link = { id: string; sent: boolean; used: boolean };
export type Person = { id: string; name: string; organizer: boolean; plays: boolean; link: Link | null };
/** ownList: whether it was drawn with the organizer's own list. */
export type Game = GameSummary & { budgetMin: number | null; budgetMax: number | null; drawn: boolean; ownList: boolean; people: Person[] };
/**
 * What the organizer is told again about the draw: whether one was tried and couldn't be made
 * (stuck), how many people were named the only time that names were given, or null, and the
 * ids of those who still play. And how many months after its delivery the game is kept.
 */
export type OrganizersGame = Game & { keepMonths: number; stuck: boolean; named: number | null; leftOut: string[] };

/** The games an account organizes: from today on, the nearest first; then the past ones, the latest first. */
export function listGames(accountId: string, today: string): Promise<GameSummary[]> {
  return withAccount(accountId, (tx) => tx<GameSummary[]>`
    select id, name, to_char(delivery_date, 'YYYY-MM-DD') as date, to_char(delete_on, 'YYYY-MM-DD') as "deleteOn" from app.games
    order by delivery_date < ${today}::date,
             case when delivery_date >= ${today}::date then delivery_date end,
             delivery_date desc, created_at desc`);
}

/** A game with everyone in it, the organizer first, or null if this account has no such game. */
export async function findGame(accountId: string, id: string): Promise<OrganizersGame | null> {
  if (!isId(id)) return null;
  return withAccount(accountId, async (tx) => {
    const [game] = await tx<Omit<OrganizersGame, "people">[]>`
      select id, name, to_char(delivery_date, 'YYYY-MM-DD') as date, to_char(delete_on, 'YYYY-MM-DD') as "deleteOn", keep_months as "keepMonths", budget_min as "budgetMin", budget_max as "budgetMax",
             drawn_at is not null as drawn, own_list as "ownList", stuck, named,
             array(select m.id from app.members m where m.game_id = g.id and m.left_out and m.plays) as "leftOut"
      from app.games g where id = ${id}::uuid`;
    return game ? { ...game, people: await peopleIn(tx, id) } : null;
  });
}

const peopleIn = (tx: TransactionSql, gameId: string) => tx<Person[]>`
  select m.id, m.name, m.organizer, m.plays,
         case when l.id is not null then json_build_object('id', l.id, 'sent', l.sent, 'used', l.used) end as link
  from app.members m left join app.links l on l.member_id = m.id
  where m.game_id = ${gameId}::uuid order by m.organizer desc, m.position`;

/** Creates a game with its organizer in it, and returns its id, or null if the account has too many. */
export function createGame(accountId: string, values: GameValues): Promise<string | null> {
  return withAccount(accountId, async (tx) => {
    // Requests from one account queue here, so the count below can't be out of date.
    await tx`select pg_advisory_xact_lock(hashtextextended(${`games of ${accountId}`}, 0))`;
    const [mine] = await tx`select count(*)::int as games from app.games`;
    if (mine!.games >= GAMES_MAX) return null;
    const [game] = await tx`
      insert into app.games (organizer_id, name, delivery_date, budget_min, budget_max, keep_months)
      values (${accountId}::uuid, ${values.name}, ${values.date}::text::date, ${values.budgetMin}::int, ${values.budgetMax}::int, ${values.keepMonths}::int) returning id`;
    await tx`insert into app.members (game_id, name, organizer, plays) values (${game!.id}::uuid, ${values.you}, true, ${values.plays ?? true})`;
    return game!.id as string;
  });
}

/** Deletes a game with everything in it, and answers whether this account had it. */
export async function deleteGame(accountId: string, id: string): Promise<boolean> {
  if (!isId(id)) return false;
  return withAccount(accountId, async (tx) => (await tx`delete from app.games where id = ${id}::uuid returning id`).length === 1);
}

type Saved = { date: string; drawn: boolean; keepMonths: number };

/**
 * Runs a change to a game, or answers null if this account has no such game. The game stays
 * locked until the transaction ends, so changes to it happen one at a time.
 */
async function changing<T>(accountId: string, id: string, change: (tx: TransactionSql, saved: Saved) => Promise<T>): Promise<T | null> {
  if (!isId(id)) return null;
  return withAccount(accountId, async (tx) => {
    const [game] = await tx<Saved[]>`
      select to_char(delivery_date, 'YYYY-MM-DD') as date, drawn_at is not null as drawn, keep_months as "keepMonths" from app.games where id = ${id}::uuid for update`;
    return game ? change(tx, game) : null;
  });
}

/** The same for a change that closes with the draw: once the game is drawn it answers `drawn`, and doesn't run. */
export const changingOpen = <T>(accountId: string, id: string, change: (tx: TransactionSql) => Promise<T>) =>
  changing<T | "drawn">(accountId, id, async (tx, { drawn }) => (drawn ? "drawn" : change(tx)));

/** What is wrong with a game's new details that the form alone can't tell. The game is locked. */
async function clashes(tx: TransactionSql, id: string, typed: Typed, saved: Saved, today: string, found: FieldErrors): Promise<FieldErrors> {
  const errors: FieldErrors = {};
  if (!found.you) {
    const [used] = await tx`select 1 from app.members
      where game_id = ${id}::uuid and not organizer and lower(name) = lower(${tidyName(typed.you)})`;
    if (used) errors.you = "repeated";
  }
  if (saved.drawn && typed.plays !== null) {
    const [same] = await tx`select 1 from app.members where game_id = ${id}::uuid and organizer and plays = ${typed.plays}`;
    if (!same) errors.plays = "drawn";
  }
  // The cleanup runs before dawn, so a game due tomorrow would go this same night.
  if (!found.keep && !found.date && typed.keep !== String(saved.keepMonths)) {
    const [soon] = await tx`select 1 where app.deletion_date(${typed.date}::text::date, ${typed.keep}::text::int) <= ${today}::text::date + 1`;
    if (soon) errors.keep = "soon";
  }
  return errors;
}

/** Saves a game's details as typed, or answers what is wrong with them. */
export const editGame = (accountId: string, id: string, typed: Typed, today: string) =>
  changing(accountId, id, async (tx, saved): Promise<{ ok: true } | { ok: false; errors: FieldErrors }> => {
    const form = readGameForm(typed, today, saved.date);
    const found = form.ok ? {} : form.errors;
    const errors = { ...found, ...(await clashes(tx, id, typed, saved, today, found)) };
    if (!form.ok || Object.keys(errors).length) return { ok: false, errors };
    const { name, you, date, budgetMin, budgetMax, keepMonths, plays } = form.values;
    await tx`update app.games set name = ${name}, delivery_date = ${date}::text::date, budget_min = ${budgetMin}::int, budget_max = ${budgetMax}::int,
      keep_months = ${keepMonths}::int where id = ${id}::uuid`;
    await tx`update app.members set name = ${you}, plays = coalesce(${plays}::boolean, plays) where game_id = ${id}::uuid and organizer`;
    return { ok: true };
  });

/** Adds a list of people to a game: all of them but the repeated ones, or nobody. */
export const addPeople = (accountId: string, id: string, list: string) =>
  changingOpen(accountId, id, async (tx): Promise<{ ok: true; added: number; skipped: number } | Extract<ListCheck, { ok: false }>> => {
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
    await tx`insert into app.links (member_id) select id from unnest(${added.map((person) => person.id as string)}::uuid[]) as added (id)`;
    return { ok: true, added: added.length, skipped: check.skipped + check.names.length - added.length };
  });

/** Removes someone but the organizer, and answers their name, or no name if they weren't there. */
export const removePerson = (accountId: string, id: string, personId: string) =>
  changingOpen(accountId, id, async (tx): Promise<{ name: string | null }> => {
    if (!isId(personId)) return { name: null };
    const [person] = await tx`delete from app.members where id = ${personId}::uuid and game_id = ${id}::uuid and not organizer returning name`;
    return { name: (person?.name as string | undefined) ?? null };
  });

/** What happened to a link named by an out-of-date page: the person joined, has a newer link, or is gone. */
export type OldLink = "joined" | "replaced" | "gone";

/** Records that a person's link was sent, unless it is no longer their link. */
export const markSent = (accountId: string, id: string, personId: string, linkId: string) =>
  changing(accountId, id, async (tx): Promise<"sent" | OldLink> => {
    if (!isId(personId) || !isId(linkId)) return "gone";
    const [sent] = await tx`update app.links l set sent = true from app.members m
      where l.id = ${linkId}::uuid and l.member_id = ${personId}::uuid and m.id = l.member_id and m.game_id = ${id}::uuid returning l.id`;
    return sent ? "sent" : oldLink(tx, id, personId);
  });

/**
 * Gives a person a new link in place of the one the organizer saw. If that one was used or
 * replaced since, nothing changes: the organizer decided without knowing it.
 */
export const replaceLink = (accountId: string, id: string, personId: string, seen: { id: string; used: boolean }) =>
  changing(accountId, id, async (tx): Promise<"made" | OldLink> => {
    if (!isId(personId) || !isId(seen.id)) return "gone";
    const [old] = await tx`delete from app.links l using app.members m
      where l.id = ${seen.id}::uuid and l.used = ${seen.used} and l.member_id = ${personId}::uuid and m.id = l.member_id and m.game_id = ${id}::uuid returning l.id`;
    if (!old) return oldLink(tx, id, personId);
    await tx`insert into app.links (member_id, renewed) values (${personId}::uuid, true)`;
    return "made";
  });

async function oldLink(tx: TransactionSql, gameId: string, personId: string): Promise<OldLink> {
  const person = (await peopleIn(tx, gameId)).find((one) => one.id === personId);
  return !person?.link ? "gone" : person.link.used ? "joined" : "replaced";
}
