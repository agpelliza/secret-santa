// People's links, as the device that opens one sees them. A device isn't an account, so it
// reads only what the database's functions answer it; see the migration.
import { db } from "./db";
import type { Game, Person } from "./games";
import { isId } from "./ids";
import { linkId } from "./link-token";

/**
 * Where a link, or a participant's page, that doesn't work on this device leads: a link
 * with no code. A page can't choose its status, and notFound() sends an empty page that
 * the browser's scripts fill in, so the proxy marks this one address as not found.
 */
export const DEAD_LINK = "/join";

export type OpenedLink =
  | { state: "unused"; name: string; organizer: string; game: string }
  | { state: "here"; member_id: string }
  | { state: "organizer"; name: string; game_id: string; used: boolean }
  | { state: "elsewhere"; organizer: string };

/** Where a link stands for this device, or null if it doesn't work. */
export async function openLink(token: string, device: Buffer | null, accountId: string | null): Promise<OpenedLink | null> {
  const id = linkId(token);
  if (!id) return null;
  const [link] = await db()<OpenedLink[]>`select * from app.open_link(${id}::uuid, ${device}::bytea, ${accountId}::uuid)`;
  return link ?? null;
}

/** Ties a link to this device, and answers whose it is, or null if it can't be used. */
export async function useLink(token: string, device: Buffer, accountId: string | null): Promise<string | null> {
  const id = linkId(token);
  if (!id) return null;
  const [row] = await db()`select app.use_link(${id}::uuid, ${device}::bytea, ${accountId}::uuid) as member`;
  return row!.member as string | null;
}

/** wrote: whether the person has written something about themselves. seen: with how many earlier links of theirs it was seen who they give to. */
export type ParticipantGame = Omit<Game, "id" | "people"> & { wrote: boolean; seen: number; people: Omit<Person, "link">[] };

/** The game as a person in it sees it, or null if this device doesn't hold that person's link. */
export async function participantGame(memberId: string, device: Buffer | null): Promise<ParticipantGame | null> {
  if (!device || !isId(memberId)) return null;
  const [row] = await db()`select app.participant_game(${memberId}::uuid, ${device}::bytea) as game`;
  return row!.game as ParticipantGame | null;
}
