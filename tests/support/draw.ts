// Helpers for tests about the draw. Nothing here imports the change's own code, so these
// tests also load on main's code, where they must fail.
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { db } from "./e2e";
import { heading, open } from "./games";
import { linkOf, pathOf } from "./links";

export const GAME = "Navidad en familia";
export const ASK = "¿Sorteamos?";
export const OWN = "Sortear con tu lista";
export const DONE = "El sorteo ya está hecho.";
export const JUST_DONE = "¡Listo, ya está el sorteo!";
export const CLOSED = "El sorteo ya se hizo, así que eso ya no se puede cambiar.";
export const CANT = "No se puede sortear con lo que eligió cada persona.";
export const STILL_CANT = "Todavía no se puede sortear con lo que eligió cada persona.";
export const LAST_TIME = "La última vez no se pudo sortear.";
export const SEEN = "Alguien ya vio a quién le regalás con un link anterior tuyo. Si no fuiste vos, otra persona lo sabe.";
export const CAUSE = (chose: string) =>
  `Puede ser por lo que ${chose}, por lo que eligió otra persona o por tus sugerencias. En este juego no te vamos a decir otros nombres, para cuidar lo que eligió cada persona.`;

const main = (page: Page) => page.locator("main");
export async function says(page: Page, ...texts: string[]) {
  for (const text of texts) await expect(main(page)).toContainText(text);
}
export async function neverSays(page: Page, ...texts: (string | RegExp)[]) {
  for (const text of texts) await expect(main(page)).not.toContainText(text);
}
export const alert = (page: Page) => main(page).getByRole("alert");

export const openGame = (page: Page, game: string) => open(page, `/games/${game}`, GAME);
export const openDraw = (page: Page, game: string) => open(page, `/games/${game}/draw`, ASK);
export const openOwn = (page: Page, game: string) => open(page, `/games/${game}/draw/own`, OWN);

const tap = (name: string) => (page: Page) => page.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
export const drawNow = tap("Sortear");
export const tryAgain = tap("Probar de nuevo");
export const drawOwn = tap("Sortear con mi lista");
export const see = tap("Ver a quién le regalás");
export const hide = tap("Ocultar");

/** Who gives to whom in a game, by name. */
export const pairsIn = async (game: string): Promise<Record<string, string>> =>
  Object.fromEntries((await db()`select g.name as giver, r.name as recipient from secret.pairs x
    join app.members g on g.id = x.giver_id join app.members r on r.id = x.recipient_id
    where x.game_id = ${game}::uuid order by g.position`).map((row) => [row.giver, row.recipient]));

/** Draws a game straight in the database, with these pairs. */
export async function drawn(game: string, pairs: Record<string, string>, ownList = false) {
  await db()`insert into secret.pairs (game_id, giver_id, recipient_id)
    select ${game}::uuid, g.id, r.id from unnest(${Object.keys(pairs)}::text[], ${Object.values(pairs)}::text[]) as x (giver, recipient)
    join app.members g on g.game_id = ${game}::uuid and g.name = x.giver join app.members r on r.game_id = ${game}::uuid and r.name = x.recipient`;
  await db()`update app.games set drawn_at = now(), own_list = ${ownList} where id = ${game}::uuid`;
}

/** Everyone gives to someone else among these people, and receives from someone. */
export function expectFair(pairs: Record<string, string>, names: string[]) {
  expect(Object.keys(pairs).sort()).toEqual([...names].sort());
  expect(Object.values(pairs).sort()).toEqual([...names].sort());
  for (const [giver, recipient] of Object.entries(pairs)) expect(giver).not.toBe(recipient);
}

/** Stores that someone marked exactly these people, and decided not to mark everyone else. */
export async function chose(game: string, name: string, marked: string[]) {
  await db()`insert into app.choices (game_id, member_id, other_id, marked, link_id)
    select m.game_id, m.id, o.id, o.name = any (${marked}::text[]), l.id from app.members m
    join app.members o on o.game_id = m.game_id and o.id <> m.id left join app.links l on l.member_id = m.id
    where m.game_id = ${game}::uuid and m.name = ${name}
    on conflict (member_id, other_id) do update set marked = excluded.marked, link_id = excluded.link_id`;
}

/** Stores that an ordinary draw was tried and couldn't be done, naming nobody. */
export const triedBefore = (game: string) => db()`update app.games set stuck = true where id = ${game}::uuid`;

/** The person whom a page shows that one gives to. */
export const recipient = (page: Page) => page.getByRole("region", { name: "A quién le regalás" }).getByRole("heading");
export const expectHidden = async (page: Page) => {
  await expect(page.getByRole("button", { name: "Ver a quién le regalás" })).toBeVisible();
  await expect(recipient(page)).toHaveCount(0);
};

/** Joins someone's link straight in the database, with a device that nobody holds. */
export const joined = (game: string, ...names: string[]) =>
  db()`update app.links set device_hash = gen_random_bytes(32) where member_id in (select id from app.members where game_id = ${game}::uuid and name = any (${names}::text[]))`;

/**
 * An answer without what always differs between two games of the same people: the ids and
 * links of the game and its people, and the ids that Next.js gives to a load or a request.
 */
export async function neutral(answer: string, game: string): Promise<string> {
  const people = await db()`select m.id, m.name, l.id as link from app.members m left join app.links l on l.member_id = m.id where m.game_id = ${game}::uuid`;
  let text = answer.replaceAll(game, "GAME");
  for (const { id, name, link } of people) {
    text = text.replaceAll(id as string, `ID-${name}`);
    if (link) text = text.replaceAll(link as string, `LINK-${name}`).replaceAll(pathOf(link as string).slice("/join/".length), `TOKEN-${name}`);
  }
  return text.replace(/"[\w-]{21}[hmv]"|\\?"b\\?":\\?"[\w-]+\\?"/g, "").split("\n").sort().join("\n");
}

/**
 * The request that a tap would send, held back, and a way for any other browser to send it
 * as its own, with its own cookies. It answers all that the server sent.
 */
export async function requestOf(page: Page, press: (page: Page) => Promise<unknown>) {
  let taken: { url: string; headers: Record<string, string>; data: Buffer } | null = null;
  await page.route("**/*", async (route) => {
    const request = route.request();
    if (request.method() !== "POST") return route.continue();
    const { cookie: _cookie, "content-length": _length, ...headers } = await request.allHeaders();
    taken = { url: request.url(), headers: Object.fromEntries(Object.entries(headers).filter(([name]) => !name.startsWith(":"))), data: request.postDataBuffer()! };
    await route.abort();
  });
  await press(page);
  await expect.poll(() => taken).not.toBeNull();
  await page.unroute("**/*");
  return async (as: BrowserContext): Promise<string> => {
    const { url, headers, data } = taken!;
    const answer = await as.request.fetch(url, { method: "POST", headers, data, maxRedirects: 0 });
    return `${answer.status()} ${JSON.stringify(answer.headers())}\n${await answer.text()}`;
  };
}

/** Whether someone's link still opens the page that asks who they are. */
export async function expectSignIn(page: Page) {
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(heading(page)).toHaveText("¿Cuál es tu email?");
}

export { linkOf };
