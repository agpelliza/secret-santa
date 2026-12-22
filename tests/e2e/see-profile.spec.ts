import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, db, signedInDevice } from "../support/e2e";
import { heading, open, people, removeSomeone, row } from "../support/games";
import { anasGame, join, otherDevice } from "../support/links";
import { about, ABOUT, follow, homeOf, NOTHING, organizerOf, save, saved, typeAbout, typeWish, wish, wishes, written, wrote } from "../support/profiles";

const VALE = { about: "Leo mucho.\nYa tengo termo.", wishes: [{ title: "Un libro", detail: "Hasta $ 20.000" }, { title: "Medias" }] };
const setPlays = (game: string, plays: boolean) => db()`update app.members set plays = ${plays} where game_id = ${game}::uuid and organizer`;

/** Vale's profile, as anyone else sees it. */
async function valesProfile(page: Page) {
  await expect(heading(page)).toHaveText("Vale");
  await expect(about(page)).toHaveText(VALE.about, { useInnerText: true });
  await expect(wishes(page).locator("b")).toHaveText(["Un libro", "Medias"]);
  await expect(wish(page, "Un libro")).toContainText("Hasta $ 20.000");
  await expect(page.getByRole("link", { name: /Editar|Agregar|Cambiar|Escribir/ })).toHaveCount(0);
  await expect(page.locator("main button")).toHaveCount(0);
  await follow(page, "Volver");
  await expect(heading(page)).toHaveText("Navidad en familia");
}

test("[profiles/see-a-person-s-profile#a-participant-opens-someone-s-profile]", async ({ page }) => {
  const { juan, vale } = await anasGame(await account());
  await wrote(vale.member, VALE);
  await join(page, juan.path);
  await row(page, "Vale").getByRole("link").click({ timeout: 5000 });
  await valesProfile(page);
  await expect(page).toHaveURL(new RegExp(`${homeOf(juan)}$`));
  // One's own name leads to one's own profile.
  await row(page, "Juan \\(vos\\)").getByRole("link").click({ timeout: 5000 });
  await expect(heading(page)).toHaveText("Tu perfil");
});

test("[profiles/see-a-person-s-profile#the-organizer-opens-someone-s-profile]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id, vale } = await anasGame(accountId);
  await wrote(vale.member, VALE);
  await open(page, `/games/${id}`, "Navidad en familia");
  await row(page, "Vale").getByRole("link").click({ timeout: 5000 });
  await valesProfile(page);
  await expect(page).toHaveURL(new RegExp(`/games/${id}$`));
  await row(page, "Ana \\(vos\\)").getByRole("link").click({ timeout: 5000 });
  await expect(heading(page)).toHaveText("Tu perfil");
});

test("[profiles/see-a-person-s-profile#someone-who-wrote-nothing]", async ({ page }) => {
  const { juan } = await anasGame(await account(), { people: ["Juan", "Vale", "Pedro"] });
  await join(page, juan.path);
  await follow(page, /^Pedro/);
  await expect(heading(page)).toHaveText("Pedro");
  await expect(page.getByText(NOTHING("Pedro"))).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(0);
});

test("[profiles/see-a-person-s-profile#nothing-is-shown-as-pending]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, { people: ["Juan", "Vale", "Pedro"] });
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  const values = new RegExp([vale.path.slice("/join/".length)].join("|"), "g");
  const sent = async (tab: Page, path: string) => {
    const html = await (await tab.goto(path))!.text();
    await expect(row(tab, "Vale").getByRole("link")).toBeVisible();
    // Next.js names each load with an id of its own.
    return html.replace(values, "").replace(/\\?"b\\?":\\?"[\w-]+\\?"|nonce="[^"]*"/g, "");
  };
  const pages: [Page, string][] = [[his.page, homeOf(juan)], [page, `/games/${id}`]];
  const before = [];
  for (const [tab, path] of pages) before.push(await sent(tab, path));
  await wrote(vale.member, VALE);
  for (const [i, [tab, path]] of pages.entries()) expect(await sent(tab, path), path).toBe(before[i]);
  // And it is where it should be.
  await open(page, `/games/${id}/people/${vale.member}`, "Vale");
  await expect(about(page)).toBeVisible();
  await his.context.close();
});

test("[profiles/see-a-person-s-profile#an-organizer-who-doesn-t-play]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await expect(row(his.page, "Ana").getByRole("link")).toBeVisible();
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(row(page, "Ana \\(vos\\)").getByRole("link")).toBeVisible();
  await expect(page.getByRole("link", { name: "Tu perfil" })).toBeVisible();
  await setPlays(id, false);
  await his.page.reload();
  await expect(row(his.page, "Ana")).toContainText("Organiza, no juega");
  await expect(row(his.page, "Ana").getByRole("link")).toHaveCount(0);
  await page.reload();
  await expect(row(page, "Ana \\(vos\\)")).toContainText("Organizás, no jugás");
  await expect(row(page, "Ana \\(vos\\)").getByRole("link")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Tu perfil" })).toHaveCount(0);
  await expect(row(page, "Juan").getByRole("link")).toBeVisible();
  await his.context.close();
});

test("[profiles/see-a-person-s-profile#stop-playing-and-play-again]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const ana = await organizerOf(id);
  await wrote(ana, { about: "Junto imanes.", wishes: [{ title: "Un imán" }] });
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await open(his.page, `${homeOf(juan)}/people/${ana}`, "Ana");
  await setPlays(id, false);
  await his.page.reload();
  await expect(heading(his.page)).toHaveText("Navidad en familia");
  expect(await his.page.content()).not.toContain("imanes");
  await open(page, `/games/${id}/profile`, "Navidad en familia");
  await open(page, `/games/${id}/people/${ana}`, "Navidad en familia");
  await setPlays(id, true);
  await open(his.page, `${homeOf(juan)}/people/${ana}`, "Ana");
  await expect(about(his.page)).toHaveText("Junto imanes.");
  await open(page, `/games/${id}/profile`, "Tu perfil");
  await expect(wishes(page).locator("b")).toHaveText(["Un imán"]);
  await his.context.close();
});

test("[profiles/see-a-person-s-profile#someone-who-just-left]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await expect(row(his.page, "Vale").getByRole("link")).toBeVisible();
  await open(page, `/games/${id}`, "Navidad en familia");
  await removeSomeone(page, "Vale");
  await expect(people(page)).toHaveCount(2);
  await row(his.page, "Vale").getByRole("link").click({ timeout: 5000 });
  await expect(people(his.page).locator("b")).toHaveText(["Ana", "Juan (vos)"]);
  await expect(heading(his.page)).toHaveText("Navidad en familia");
  await expect(his.page.locator("main").getByRole("alert")).toHaveCount(0);
  await his.context.close();
});

test("[profiles/see-a-person-s-profile#stop-playing-with-the-form-open]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  const ana = await organizerOf(id);
  await wrote(ana, { about: "Junto imanes." });
  await typeAbout(page, `/games/${id}`, "Otra cosa");
  const second = await context.newPage();
  await typeWish(second, `/games/${id}`, "Un imán");
  const settings = await context.newPage();
  await open(settings, `/games/${id}/edit`, "Editar el juego");
  await settings.getByText("Yo también participo").click();
  await save(settings);
  await expect(heading(settings)).toHaveText("Navidad en familia");
  for (const tab of [page, second]) {
    await save(tab);
    await expect(heading(tab)).toHaveText("Navidad en familia");
    await expect(people(tab).first()).toContainText("Organizás, no jugás");
    await expect(tab.locator("main").getByRole("alert")).toHaveCount(0);
  }
  await setPlays(id, true);
  await open(page, `/games/${id}/profile`, "Tu perfil");
  await expect(about(page)).toHaveText("Junto imanes.");
  expect(await written(ana)).toEqual({ about: "Junto imanes.", wishes: [] });
  // The form still works once she plays.
  await typeAbout(page, `/games/${id}`, "Otra cosa");
  await expect(page.getByLabel(ABOUT)).toHaveValue("Otra cosa");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
});
