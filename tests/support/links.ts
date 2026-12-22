// Helpers for tests about people's links. Nothing here imports the change's own code, so
// these tests also load on main's code, where they must fail. The link's code is made here
// independently, from its description in the design.
import { createHmac, randomUUID } from "node:crypto";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { db } from "./e2e";
import { gameOf, heading } from "./games";

/** The name Instagram's own browser gives itself on an iPhone. */
export const INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 385.0.0.26.84 (iPhone15,2; iOS 18_5; es_AR)";
export const DEVICE_COOKIE = "__Host-device";
export const OOPS = "Algo salió mal. Probá de nuevo en unos minutos.";
export const DEAD = "Este link no funciona";
export const USED = "Este link ya se usó en otro dispositivo";

/** The address of the link with an id: the id's 16 bytes and the first 16 of its keyed check. */
export function pathOf(linkId: string): string {
  const id = Buffer.from(linkId.replaceAll("-", ""), "hex");
  const check = createHmac("sha256", Buffer.from(process.env.LINKS_KEY ?? "", "base64url")).update(`link:${id.toString("hex")}`).digest();
  return `/join/${Buffer.concat([id, check.subarray(0, 16)]).toString("base64url")}`;
}

export type StoredLink = { id: string; member: string; sent: boolean; used: boolean; path: string };

/** A person's link as it is stored. On main's code there are none, so it makes one up. */
export async function linkOf(gameId: string, name: string): Promise<StoredLink> {
  const [there] = await db()`select to_regclass('app.links') is not null as there`;
  if (!there!.there) return { id: randomUUID(), member: randomUUID(), sent: false, used: false, path: pathOf(randomUUID()) };
  const [link] = await db()`select l.id, l.member_id as member, l.sent, l.used from app.links l join app.members m on m.id = l.member_id
    where m.game_id = ${gameId}::uuid and m.name = ${name}`;
  return { ...(link as unknown as StoredLink), path: pathOf(link!.id as string) };
}

/** Replaces a person's link, as the organizer does from another device. */
export async function replaceLink(gameId: string, name: string): Promise<StoredLink> {
  const { member } = await linkOf(gameId, name);
  await db()`delete from app.links where member_id = ${member}::uuid`;
  await db()`insert into app.links (member_id) values (${member}::uuid)`;
  return linkOf(gameId, name);
}

export const yes = (page: Page) => page.getByRole("button", { name: /Sí, soy yo|Entrando…/ });

/** Opens a link and confirms, and waits for the person's page. */
export async function join(page: Page, path: string, game = "Navidad en familia") {
  await page.goto(path);
  await expect(heading(page)).toHaveText(/^¿Sos /);
  await yes(page).click();
  await expect(heading(page)).toHaveText(game);
}

/** Another device: a browser that shares nothing with the test's own. */
export async function otherDevice(browser: Browser, options: Parameters<Browser["newContext"]>[0] = {}): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext(options);
  return { context, page: await context.newPage() };
}

/** Ana's game with Juan and Vale in it. */
export async function anasGame(accountId: string, details: Parameters<typeof gameOf>[1] = {}) {
  const id = await gameOf(accountId, { people: ["Juan", "Vale"], ...details });
  return { id, juan: await linkOf(id, "Juan"), vale: await linkOf(id, "Vale") };
}

/** The right to call one of the functions links go through, to take away and give back. */
export const calling = (name: string) => ({ take: `revoke execute on function app.${name} from app`, back: `grant execute on function app.${name} to app` });
export const using = calling("use_link(uuid, bytea, uuid)");
export const opening = calling("open_link(uuid, bytea, uuid)");
export const seeing = calling("participant_game(uuid, bytea)");

/** Runs something while `app` lacks a right, as if the database failed at that point. */
export async function without(right: { take: string; back: string }, run: () => Promise<void>) {
  await db().unsafe(right.take);
  try {
    await run();
  } finally {
    await db().unsafe(right.back);
  }
}
