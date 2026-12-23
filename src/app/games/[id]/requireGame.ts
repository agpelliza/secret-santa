import { askerAtGame } from "@/app/_person/asker";
import type { Game } from "@/server/games";

/** The game a page under /games/[id] is about, for its organizer only: anyone else gets "not found". */
export const requireGame = async (params: Promise<{ id: string }>): Promise<Game> => (await askerAtGame(params)).game;
