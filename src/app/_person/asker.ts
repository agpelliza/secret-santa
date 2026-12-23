// Who a page or a form is for. A participant's are under /play/<their id> and go only by the
// device; an organizer's are under /games/<the game's id> and go only by the account. So a
// browser that holds both is never allowed more by one than its page asks for.
import { notFound } from "next/navigation";
import { thisDevice } from "@/server/device";
import { findGame, type OrganizersGame } from "@/server/games";
import type { Asker } from "@/server/profiles";
import { requireAccount } from "@/server/session";

/**
 * home: the page of theirs that the others lead back to, and that says why if they have lost
 * their access. game: the organizer's.
 */
export type AskerAt = Asker & { home: string; game?: OrganizersGame };

export async function askerAtPlay(params: Promise<{ member: string }>): Promise<AskerAt> {
  const { member } = await params;
  return { home: `/play/${member}`, member, device: await thisDevice(), account: null };
}

/** The organizer of a game: anyone else gets "not found". */
export async function askerAtGame(params: Promise<{ id: string }>): Promise<AskerAt & { game: OrganizersGame; account: string }> {
  const account = await requireAccount();
  const game = await findGame(account, (await params).id);
  if (!game) notFound();
  return { home: `/games/${game.id}`, member: game.people.find((person) => person.organizer)!.id, device: null, account, game };
}

/** The asker a form names by its home, checked again. */
export function askerFrom(home: string): Promise<AskerAt> {
  const [, place, id] = /^\/(play|games)\/([\w-]+)$/.exec(home) ?? notFound();
  return place === "play" ? askerAtPlay(Promise.resolve({ member: id! })) : askerAtGame(Promise.resolve({ id: id! }));
}
