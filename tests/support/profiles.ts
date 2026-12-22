// Helpers for tests about profiles and exclusions. Nothing here imports the change's own
// code, so these tests also load on main's code, where they must fail. `home` is the page a
// person starts from: /play/<their id> for a participant, /games/<the game's id> for the organizer.
import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { db } from "./e2e";
import { heading, open } from "./games";
import type { StoredLink } from "./links";

export const NOTHING = (name: string) => `${name} no escribió nada. Alguien cercano te puede dar ideas.`;

/** The page of the person whose link this is. */
export const homeOf = (link: StoredLink) => `/play/${link.member}`;

/** The organizer's own id in a game. */
export const organizerOf = async (game: string) =>
  (await db()`select id from app.members where game_id = ${game}::uuid and organizer`)[0]!.id as string;

export type StoredWish = { title: string; detail?: string | null };

/** Puts what someone wrote straight into the database. */
export async function wrote(member: string, { about, wishes = [] }: { about?: string; wishes?: StoredWish[] }) {
  if (about) await db()`insert into app.profiles (member_id, about) values (${member}::uuid, ${about})`;
  for (const { title, detail = null } of wishes) await db()`insert into app.wishes (member_id, id, title, detail) values (${member}::uuid, ${randomUUID()}::uuid, ${title}, ${detail})`;
}

/** What someone wrote, as it is stored. */
export async function written(member: string): Promise<{ about: string | null; wishes: { title: string; detail: string | null }[] }> {
  const [profile] = await db()`select about from app.profiles where member_id = ${member}::uuid`;
  const wishes = await db()<{ title: string; detail: string | null }[]>`select title, detail from app.wishes where member_id = ${member}::uuid order by position`;
  return { about: (profile?.about as string | undefined) ?? null, wishes: wishes.map(({ title, detail }) => ({ title, detail })) };
}

export const ABOUT = "Contá algo de vos";
export const TITLE = "¿Qué te gustaría?";
export const DETAIL = "Precio, link o detalle (opcional)";

export const save = (page: Page) => page.getByRole("button", { name: "Guardar" }).click({ timeout: 5000 });
/** Follows a link, failing quickly where there is none. */
export const follow = (page: Page, name: string | RegExp) => page.getByRole("link", { name }).click({ timeout: 5000 });

/** Opens the form for one's text and fills it in. */
export async function typeAbout(page: Page, home: string, about: string) {
  await open(page, `${home}/profile/about`, "Sobre vos");
  await page.getByLabel(ABOUT).fill(about);
}

/** Opens the form for a new wish and fills it in. */
export async function typeWish(page: Page, home: string, title: string, detail = "") {
  await open(page, `${home}/profile/wishes/new`, "Un deseo nuevo");
  await page.getByLabel(TITLE).fill(title);
  await page.getByLabel(DETAIL).fill(detail);
}

/** The text someone wrote about themselves, on a profile. */
export const about = (page: Page) => page.locator("main .written");
export const wishes = (page: Page) => page.getByRole("listitem");
export const wish = (page: Page, title: string) => wishes(page).filter({ has: page.locator("b", { hasText: title }) });

/** Checks that "Tu perfil" is open and says something. */
export async function saved(page: Page, notice: string) {
  await expect(heading(page)).toHaveText("Tu perfil");
  await expect(page.getByRole("status")).toHaveText(notice);
}
