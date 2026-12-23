import { redirect } from "next/navigation";
import { askerAtGame } from "@/app/_person/asker";
import { PLAYERS_MIN } from "@/domain/names";

/** The game that one of the draw's pages is about. Once it is drawn, or with too few people, its own page opens, and shows how it stands. */
export async function openToDraw(params: Promise<{ id: string }>) {
  const { game, account } = await askerAtGame(params);
  const players = game.people.filter((person) => person.plays);
  if (game.drawn || players.length < PLAYERS_MIN) redirect(`/games/${game.id}`);
  return { game, account, players };
}
