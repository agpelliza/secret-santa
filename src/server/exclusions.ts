// Who is not to be drawn with whom. The organizer suggests pairs, which row-level security
// keeps to the games they organize. What each person chose is closed to the server's own
// role, the organizer's requests included: the database's functions answer only to the
// person's proof; see the migration.
import { db, withAccount } from "./db";
import { changingOpen } from "./games";
import { isId } from "./ids";
import type { Asker } from "./profiles";

/** Ids of the people who are marked and who were suggested. renewed: say that a choice made with an earlier link still counts. */
export type Choice = { marked: string[]; suggested: string[]; renewed: boolean };

/** What the asker's page shows, or null if they may not see it. */
export async function readChoice({ member, device, account }: Asker): Promise<Choice | null> {
  if (!isId(member)) return null;
  const [row] = await db()`select app.read_choice(${member}::uuid, ${device}::bytea, ${account}::uuid) as choice`;
  return row!.choice as Choice | null;
}

/** What saving a choice answers: `everyone` when nobody would be left unmarked, `drawn` when it is too late; null if the asker may not. */
export type SavedChoice = "saved" | "everyone" | "drawn" | null;

/** Saves whom the asker marked, of those their page listed. */
export async function saveChoice({ member, device, account }: Asker, listed: string[], marked: string[]): Promise<SavedChoice> {
  if (!isId(member)) return null;
  const [row] = await db()`select app.save_choice(${member}::uuid, ${device}::bytea, ${account}::uuid, ${listed.filter(isId)}::uuid[], ${marked.filter(isId)}::uuid[]) as answer`;
  return row!.answer as SavedChoice;
}

/** Two people the organizer suggested to separate, by their ids. */
export type Suggestion = { id: string; one: string; other: string };

/** A game's suggestions in which both people play, in the order they were made. */
export const listSuggestions = (accountId: string, gameId: string): Promise<Suggestion[]> =>
  withAccount(accountId, (tx) => tx<Suggestion[]>`
    select s.id, s.one_id as one, s.other_id as other
    from app.suggestions s join app.members a on a.id = s.one_id join app.members b on b.id = s.other_id
    where s.game_id = ${gameId}::uuid and a.plays and b.plays order by s.position`);

/** Suggests separating two people, unless one of them left the game or doesn't play. */
export const suggest = (accountId: string, gameId: string, one: string, other: string) =>
  changingOpen(accountId, gameId, async (tx): Promise<"added" | "already" | "gone"> => {
    if (!isId(one) || !isId(other)) return "gone";
    const players = await tx`select 1 from app.members where game_id = ${gameId}::uuid and plays and id in (${one}::uuid, ${other}::uuid)`;
    if (players.length < 2) return "gone";
    const [added] = await tx`insert into app.suggestions (game_id, one_id, other_id) values (${gameId}::uuid, ${one}::uuid, ${other}::uuid) on conflict do nothing returning id`;
    return added ? "added" : "already";
  });

/** Takes a suggestion back, if it is still there. */
export const takeBack = (accountId: string, gameId: string, id: string) =>
  changingOpen(accountId, gameId, async (tx): Promise<"taken"> => {
    if (isId(id)) await tx`delete from app.suggestions where id = ${id}::uuid and game_id = ${gameId}::uuid`;
    return "taken";
  });
