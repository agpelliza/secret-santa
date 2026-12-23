// Helpers for tests about who is not to be drawn with whom. Nothing here imports the
// change's own code, so these tests also load on main's code, where they must fail.
import { expect, type Browser, type Page } from "@playwright/test";
import { db } from "./e2e";
import { heading, open, options, row } from "./games";
import { join, linkOf, otherDevice, type StoredLink } from "./links";
import { homeOf, save } from "./profiles";

export const CHOICE = "Con quién no querés que te toque";
export const SEPARATE = "A quiénes separar";
export const LEAVE_ONE = "Dejá al menos a una persona sin marcar.";
export const NOBODY_ELSE = "Todavía no hay nadie más en el juego.";
export const NEW_LINK_NOTE = "Si alguien ya eligió con un link anterior tuyo, eso sigue valiendo hasta que guardes de nuevo.";

export const openChoice = (page: Page, home: string) => open(page, `${home}/choice`, CHOICE);
export const openSuggestions = (page: Page, game: string) => open(page, `/games/${game}/suggestions`, SEPARATE);

export const box = (page: Page, name: string) => page.getByRole("checkbox", { name: new RegExp(`^${name}\\b`) });

/** Everyone a choice's page lists, as "Vale", "Vale*" when marked, and with what it says beside them. */
export const listed = (page: Page) => page.locator("label.check").evaluateAll((labels) => labels.map((label) => {
  const [name, ...rest] = (label as HTMLElement).innerText.trim().split("\n");
  return `${name}${label.querySelector("input")!.checked ? "*" : ""}${rest.length ? ` (${rest.join(" ")})` : ""}`;
}));

/** Opens someone's choice, and checks everyone it lists. */
export async function expectChoice(page: Page, home: string, people: string[]) {
  await openChoice(page, home);
  expect(await listed(page)).toEqual(people);
}

/** Leaves exactly these people marked on the page that is open. */
export async function mark(page: Page, names: string[]) {
  for (const label of await listed(page)) {
    const name = label.replace(/\*? ?(\(.*\))?$/, "");
    await box(page, name).setChecked(names.includes(name));
  }
}

/** Opens someone's choice, marks exactly these people and saves. */
export async function choose(page: Page, home: string, names: string[]) {
  await openChoice(page, home);
  await mark(page, names);
  await save(page);
  await expect(page.getByRole("status")).toHaveText("Guardamos tu elección.");
}

/** Whom someone marked or left unmarked, as it is stored. */
export const storedChoice = async (member: string): Promise<Record<string, boolean>> =>
  Object.fromEntries((await db()`select o.name, c.marked from app.choices c join app.members o on o.id = c.other_id where c.member_id = ${member}::uuid order by o.position`).map((one) => [one.name, one.marked]));

const memberOf = async (game: string, name: string) =>
  (await db()`select id from app.members where game_id = ${game}::uuid and name = ${name}`)[0]!.id as string;

/** Puts a suggestion straight into the database. */
export const suggested = async (game: string, one: string, other: string) =>
  db()`insert into app.suggestions (game_id, one_id, other_id) values (${game}::uuid, ${await memberOf(game, one)}::uuid, ${await memberOf(game, other)}::uuid)`;

/** The pairs suggested in a game, as they are stored. */
export const storedPairs = async (game: string): Promise<string[]> =>
  (await db()`select a.name || ' y ' || b.name as pair from app.suggestions s join app.members a on a.id = s.one_id join app.members b on b.id = s.other_id
    where s.game_id = ${game}::uuid order by s.position`).map((one) => one.pair as string);

/** The pairs the page lists. */
export const pairs = (page: Page) => page.getByRole("listitem").locator("span");

export async function pick(page: Page, one: string, other: string) {
  await page.getByLabel("Una persona").selectOption({ label: one }, { timeout: 5000 });
  await page.getByLabel("La otra").selectOption({ label: other }, { timeout: 5000 });
}
export const suggest = (page: Page) => page.getByRole("button", { name: "Sugerir" }).click({ timeout: 5000 });
export const takeBack = (page: Page, pair: string) => page.getByRole("button", { name: `Quitar ${pair}` }).click({ timeout: 5000 });

export const setPlays = (game: string, plays: boolean) => db()`update app.members set plays = ${plays} where game_id = ${game}::uuid and organizer`;

/** Someone's own device, which has joined with their link. */
export async function deviceOf(browser: Browser, link: StoredLink) {
  const { page, context } = await otherDevice(browser);
  await join(page, link.path);
  return { page, home: homeOf(link), done: () => context.close() };
}

/** Makes a new link for someone, as the organizer whose browser this is. */
export async function replaceLink(page: Page, game: string, name: string) {
  await open(page, `/games/${game}`, "Navidad en familia");
  await options(page, name);
  await page.getByRole("dialog").getByRole("button", { name: "Hacer un link nuevo" }).click();
  await expect(row(page, name).getByRole("status")).toBeVisible();
}

/** Makes a new link for someone, and opens it on another device. */
export async function newLinkFor(page: Page, browser: Browser, game: string, name: string) {
  await replaceLink(page, game, name);
  const link = await linkOf(game, name);
  return { ...(await deviceOf(browser, link)), link };
}

/**
 * What the server sends for a page, without what changes on every load by itself: Next.js's
 * id for the load, and the id a new wish's form gets.
 */
export async function sent(page: Page, path: string, title?: string): Promise<string> {
  const html = await (await page.goto(path))!.text();
  if (title) await expect(heading(page)).toHaveText(title);
  const wish = /name="wish" value="([\w-]+)"/.exec(html)?.[1];
  return (wish ? html.replaceAll(wish, "") : html).replace(/\\?"b\\?":\\?"[\w-]+\\?"/g, "");
}

/** Every page a participant has, about themselves and the others. */
export const pagesOf = (link: StoredLink, others: string[]) => {
  const home = homeOf(link);
  return [home, ...["profile", "profile/about", "profile/wishes/new", "choice", ...others.map((id) => `people/${id}`)].map((path) => `${home}/${path}`)];
};

/** Every page the organizer has about a game. */
export const pagesOfOrganizer = (game: string, others: string[]) => {
  const home = `/games/${game}`;
  return ["/games", home, ...["profile", "profile/about", "profile/wishes/new", "choice", "suggestions", "edit", "people/new", ...others.map((id) => `people/${id}`)].map((path) => `${home}/${path}`)];
};
