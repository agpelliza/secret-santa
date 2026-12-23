import type { OrganizersGame } from "@/server/games";

type T = (key: "you", values: { name: string }) => string;

/** A person's name as the organizer sees it, who is "(vos)" to themselves. */
export const nameOf = ({ name, organizer }: { name: string; organizer: boolean }, t: T) => (organizer ? t("you", { name }) : name);

/** The names of these people, in the order of the game's list. */
export const namesOf = (game: OrganizersGame, ids: string[], t: T) =>
  game.people.filter(({ id }) => ids.includes(id)).map((person) => nameOf(person, t));
