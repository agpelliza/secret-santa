import { notFound } from "next/navigation";
import { findGame, type Game } from "@/server/games";
import { requireAccount } from "@/server/session";

/** The game a page under /games/[id] is about, for its organizer only: anyone else gets "not found". */
export async function requireGame(params: Promise<{ id: string }>): Promise<Game> {
  const accountId = await requireAccount();
  const game = await findGame(accountId, (await params).id);
  if (!game) notFound();
  return game;
}
