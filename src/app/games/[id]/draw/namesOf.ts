import type { OrganizersGame } from "@/server/games";

/** The names of these people, in the order of the game's list, as the organizer sees them. */
export const namesOf = (game: OrganizersGame, ids: string[], t: (key: "you", values: { name: string }) => string) =>
  game.people.filter(({ id }) => ids.includes(id)).map(({ name, organizer }) => (organizer ? t("you", { name }) : name));
