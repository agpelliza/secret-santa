// The draw, and who each person gives to. The database draws and keeps the pairs, which the
// server's own role can't read; see the migration.
import { db } from "./db";
import { isId } from "./ids";
import type { Asker } from "./profiles";

/**
 * What a draw answers. When it can't be made, people holds the ids to name: `short`, by what
 * everyone chose, or by the organizer's suggestions alone or with their own marks; or
 * `still`, those named the first time, of the `named` there were.
 */
export type DrawAnswer =
  | { answer: "drawn" | "already" | "few" | "untried" }
  | { answer: "short"; by: "everyone" | "suggestions" | "organizer"; people: string[] }
  | { answer: "still"; named: number; people: string[] };

/** Draws a game, with what everyone chose or with the organizer's own list. Null if this account has no such game. */
export async function drawGame(accountId: string, gameId: string, ownList: boolean): Promise<DrawAnswer | null> {
  if (!isId(gameId)) return null;
  const [row] = await db()`select app.draw(${gameId}::uuid, ${accountId}::uuid, ${ownList}) as answer`;
  return row!.answer as DrawAnswer | null;
}

/** Who the asker gives to, or null if they may not see it. It is noted that their link saw it. */
export async function whoTheyGiveTo({ member, device, account }: Asker): Promise<{ id: string; name: string } | null> {
  if (!isId(member)) return null;
  const [row] = await db()`select app.reveal(${member}::uuid, ${device}::bytea, ${account}::uuid) as person`;
  return row!.person as { id: string; name: string } | null;
}
