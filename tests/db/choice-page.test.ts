// "Con quién no querés que te toque" reads the people and then the marks. Whoever is added
// and suggested between those two reads must not be listed as unmarked: saving would then
// drop a suggestion that the person never saw.
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { admin } from "../support/db";
import { devices, newAccount, newGame, newPerson, type Game } from "../support/db-game";

const pg = admin();
let account: string;
let game: Game;
/** What happens once the first of the two reads has its answer. */
let meanwhile: (() => Promise<unknown>) | null = null;

const thenMeanwhile = <A extends unknown[], T>(read: (...args: A) => Promise<T>) => async (...args: A): Promise<T> => {
  const answer = await read(...args);
  const change = meanwhile;
  meanwhile = null;
  await change?.();
  return answer;
};
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/server/links", async (original) => {
  const real = await original<typeof import("@/server/links")>();
  return { ...real, participantGame: thenMeanwhile(real.participantGame) };
});
vi.mock("@/server/exclusions", async (original) => {
  const real = await original<typeof import("@/server/exclusions")>();
  return { ...real, readChoice: thenMeanwhile(real.readChoice) };
});

beforeAll(async () => {
  account = await newAccount(pg);
  game = await newGame(pg, account);
});
afterAll(async () => {
  await pg`delete from app.games where organizer_id = ${account}::uuid`;
  await pg`delete from app.accounts where id = ${account}::uuid`;
  await pg.end();
});

type Listed = { name: string; marked: boolean; suggested: boolean };
/** The people a page's form gets, wherever the form is in what the page returns. */
function peopleIn(node: unknown): Listed[] | null {
  if (Array.isArray(node)) return node.map(peopleIn).find(Boolean) ?? null;
  const props = (node as { props?: { people?: Listed[]; children?: unknown } } | null)?.props;
  return props ? props.people ?? peopleIn(props.children) : null;
}

it("[exclusions/choose-who-not-to-be-drawn-with#suggested-while-choosing] while the page is being read", async () => {
  const { Choice } = await import("@/app/_person/Choice");
  const list = async () => peopleIn(await Choice({ asker: { member: game.juan, device: devices.juan, account: null, home: `/play/${game.juan}` } }))!;
  meanwhile = async () => {
    const luz = await newPerson(pg, game.id, "Luz");
    await pg`insert into app.suggestions (game_id, one_id, other_id) values (${game.id}::uuid, ${game.juan}::uuid, ${luz}::uuid)`;
  };
  const during = await list();
  expect(meanwhile).toBeNull();
  expect(during.map((person) => person.name)).toEqual(expect.arrayContaining(["Ana", "Vale", "Pedro"]));
  expect(during.filter((person) => person.name === "Luz" && !(person.marked && person.suggested))).toEqual([]);
  // The next time, she is there with the suggestion.
  expect((await list()).find((person) => person.name === "Luz")).toMatchObject({ marked: true, suggested: true });
});
