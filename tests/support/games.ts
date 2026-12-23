// Helpers for tests about games. Dates are worked out from today in Buenos Aires, since
// the end-to-end tests run on the real clock. Nothing here imports the change's own code,
// so these tests also load on main's code, where they must fail.
import { expect, type Page } from "@playwright/test";
import { inDays, monthsAfter, today } from "./dates";
import { db } from "./e2e";

export { inDays, monthsAfter, today };

/** The last date a game can have today: one year from today (28 February when that day is a 29th). */
export const lastDay = () => `${Number(today().slice(0, 4)) + 1}${today().slice(4).replace("-02-29", "-02-28")}`;

/** Slows down the page's own requests, so something can happen while one is running. */
export const slowly = (page: Page) =>
  page.route("**/games/**", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });

/** Cuts the connection for the page's own requests that change something, before or after the server has them. */
export const cutOff = (page: Page, when: "before" | "after" = "before") =>
  page.route("**/*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    if (when === "after") await route.fetch({ maxRedirects: 0 });
    return route.abort();
  });

/** A date as the app writes it, such as "jueves, 24 de diciembre de 2026". */
export const inWords = (date: string) =>
  new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

type Details = { name?: string; date?: string; organizer?: string; plays?: boolean; min?: number | null; max?: number | null; people?: string[]; /** Months to keep it, if not a year. */ keep?: number };

/** Puts a game straight into the database, and returns its id. */
export async function gameOf(accountId: string, { name = "Navidad en familia", date = inDays(30), organizer = "Ana", plays = true, min = null, max = null, people = [], keep }: Details = {}) {
  const [game] = await db()`insert into app.games (organizer_id, name, delivery_date, budget_min, budget_max)
    values (${accountId}::uuid, ${name}, ${date}, ${min}::int, ${max}::int) returning id`;
  const id = game!.id as string;
  if (keep) await db()`update app.games set keep_months = ${keep} where id = ${id}::uuid`;
  await db()`insert into app.members (game_id, name, organizer, plays) values (${id}::uuid, ${organizer}, true, ${plays})`;
  if (people.length) {
    await db()`insert into app.members (game_id, name) select ${id}::uuid, name from unnest(${people}::text[]) with ordinality as p (name, n) order by n`;
  }
  // On main's code, where these tests must fail for the right reason, there are no links.
  const [links] = await db()`select to_regclass('app.links') is not null as there`;
  if (links!.there) await db()`insert into app.links (member_id) select id from app.members where game_id = ${id}::uuid and not organizer`;
  return id;
}

export const somePeople = (count: number) => Array.from({ length: count }, (_, i) => `Persona ${i + 1}`);

/** An account's games as they are stored, oldest first. */
export const storedGames = (accountId: string) =>
  db()`select id, name, to_char(delivery_date, 'YYYY-MM-DD') as date, budget_min as min, budget_max as max
       from app.games where organizer_id = ${accountId}::uuid order by created_at`;

/** The names in a game as they are stored, in order. */
export const storedNames = async (gameId: string): Promise<string[]> =>
  (await db()`select name from app.members where game_id = ${gameId}::uuid order by position`).map((row) => row.name as string);

/** Signs the account out everywhere, as another of its devices would. */
export const signOutElsewhere = (accountId: string) => db()`delete from app.sessions where account_id = ${accountId}::uuid`;

/** What a page says about when a game is deleted, kept some months after a date. */
export const deletion = (date: string, months: number) => `Se borra: ${inWords(monthsAfter(date, months))}`;
export const KEEP = "Cuánto guardarlo después de la entrega";

export const heading = (page: Page) => page.getByRole("heading", { level: 1 });
export const people = (page: Page) => page.getByRole("listitem");
/** One person's row in a game's list. */
export const row = (page: Page, name: string) => people(page).filter({ has: page.locator("b", { hasText: new RegExp(`^${name}$`) }) });

/** Opens a person's options on a game's page. */
export const options = (page: Page, name: string) => page.getByRole("button", { name: `Opciones de ${name}` }).click({ timeout: 5000 });

/** Removes a person through their options. */
export async function removeSomeone(page: Page, name: string) {
  await options(page, name);
  await page.getByRole("dialog").getByRole("button", { name: "Quitar del juego" }).click({ timeout: 5000 });
}

/** Puts a value in every hidden field with a name, as a request made by hand would. */
export const aim = (page: Page, field: string, value: string) =>
  page.locator(`input[type=hidden][name=${field}]`).evaluateAll((fields, to) => fields.forEach((input) => { (input as HTMLInputElement).value = to; }), value);

/** Opens a page and checks its main heading, which fails quickly where the page doesn't exist. */
export async function open(page: Page, path: string, title: string) {
  await page.goto(path);
  await expect(heading(page)).toHaveText(title);
}

type Typed = { name?: string; you?: string; date?: string; from?: string; to?: string };

/** Opens the create form and fills it in. */
export async function fillNewGame(page: Page, { name = "Navidad en familia", you = "Ana", date = inDays(30), from = "", to = "" }: Typed = {}) {
  await open(page, "/games/new", "Nuevo juego");
  await page.getByLabel("Nombre del juego").fill(name);
  await page.getByLabel("Tu nombre").fill(you);
  await page.getByLabel("Fecha de entrega de los regalos").fill(date);
  await page.getByLabel("Desde").fill(from);
  await page.getByLabel("Hasta").fill(to);
}

/** A field's error: announced, and tied to the field. */
export async function expectError(page: Page, label: string, text: string) {
  const field = page.getByLabel(label);
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(new RegExp(text.replace(/[.?]/g, "\\$&")));
}

/** Sends the page's form twice in the same instant, before the page can show the first is on its way. */
export async function submitTwice(page: Page) {
  // The page's scripts are what hold the second one back.
  await page.waitForLoadState("networkidle");
  await page.locator("main form").evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
}
