import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, db, signedInDevice } from "../support/e2e";
import { aim, heading, open, options, row, signOutElsewhere } from "../support/games";
import { anasGame, DEAD, join, otherDevice } from "../support/links";
import { mark, openChoice, openSuggestions, pick, storedChoice, storedPairs, suggest } from "../support/exclusions";
import { about, follow, homeOf, organizerOf, save, saved, TITLE, typeAbout, typeWish, written, wrote } from "../support/profiles";

const NOT_FOUND = "No encontramos esta página";
const VALE = { about: "Leo mucho.", wishes: [{ title: "Un libro", detail: "Usado" }] };

/** Makes a new link for Juan, as Ana does. */
async function replaceJuan(page: Page, game: string) {
  await open(page, `/games/${game}`, "Navidad en familia");
  await options(page, "Juan");
  await page.getByRole("dialog").getByRole("button", { name: "Hacer un link nuevo" }).click();
  await expect(row(page, "Juan").getByRole("status")).toBeVisible();
}

test("[profiles/only-yourself-can-write-your-profile#writing-someone-else-s-profile]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId);
  await wrote(vale.member, VALE);
  const [stored] = await db()`select id from app.wishes where member_id = ${vale.member}::uuid`;
  const hers = stored!.id as string;
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  for (const [view, home, own] of [[his.page, homeOf(juan), juan.member], [page, `/games/${id}`, await organizerOf(id)]] as const) {
    await wrote(own, { wishes: [{ title: "Propio" }] });
    const change = async (label = "Guardar") => {
      await open(view, `${home}/profile`, "Tu perfil");
      await follow(view, "Editar Propio");
      await expect(heading(view)).toHaveText("Cambiar deseo");
      await view.getByLabel(TITLE).fill("Robado");
      await aim(view, "wish", hers);
      return () => view.getByRole("button", { name: label }).click();
    };
    // Aimed at Vale, whose link neither of them holds.
    for (const prepare of [
      async () => { await typeAbout(view, home, "Robado"); return () => save(view); },
      async () => { await typeWish(view, home, "Robado"); return () => save(view); },
      () => change(),
      () => change("Borrar deseo"),
    ]) {
      const submit = await prepare();
      await aim(view, "home", homeOf(vale));
      await submit();
      await expect(heading(view)).toHaveText(DEAD);
      expect(await written(vale.member)).toEqual(VALE);
    }
    // From one's own page, with the id of her wish.
    await (await change("Borrar deseo"))();
    await saved(view, "Borramos el deseo.");
    expect(await written(vale.member)).toEqual(VALE);
    await (await change())();
    await saved(view, "Guardamos tu deseo.");
    expect(await written(vale.member)).toEqual(VALE);
  }
  await his.context.close();
});

test("[profiles/only-yourself-can-write-your-profile#reading-another-game-s-profiles]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  await anasGame(accountId, { name: "Otro juego" });
  const owner = await otherDevice(browser);
  const theirs = await anasGame((await signedInDevice(owner.context)).accountId, { organizer: "Marisol", people: ["Juan", "Vale"] });
  await wrote(theirs.vale.member, VALE);
  const { juan } = await anasGame(await account());
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  // It is there for its own organizer.
  await open(owner.page, `/games/${theirs.id}/people/${theirs.vale.member}`, "Vale");
  await expect(about(owner.page)).toHaveText(VALE.about);
  for (const [view, path, title] of [
    [his.page, `${homeOf(theirs.juan)}/people/${theirs.vale.member}`, DEAD], [his.page, `${homeOf(theirs.vale)}/profile`, DEAD],
    [page, `/games/${theirs.id}/people/${theirs.vale.member}`, NOT_FOUND], [page, `/games/${theirs.id}/profile`, NOT_FOUND],
  ] as const) {
    const html = await (await view.goto(path))!.text();
    await expect(heading(view)).toHaveText(title);
    for (const secret of ["Vale", "Marisol", "Navidad", VALE.about, "Un libro"]) expect(html, `${path}: ${secret}`).not.toContain(secret);
  }
  await Promise.all([owner.context.close(), his.context.close()]);
});

test("[profiles/only-yourself-can-write-your-profile#another-game-s-person-from-one-s-own-page]", async ({ page }) => {
  const { juan, vale } = await anasGame(await account());
  const theirs = await anasGame(await account(), { people: ["Juan", "Vale", "Marisol"] });
  await wrote(vale.member, { about: "Del mismo juego" });
  await wrote(theirs.vale.member, VALE);
  await join(page, juan.path);
  await open(page, `${homeOf(juan)}/people/${vale.member}`, "Vale");
  await expect(about(page)).toHaveText("Del mismo juego");
  for (const person of [theirs.vale.member, "inventado"]) {
    const html = await (await page.goto(`${homeOf(juan)}/people/${person}`))!.text();
    await expect(heading(page)).toHaveText("Navidad en familia");
    await expect(page).toHaveURL(new RegExp(`${homeOf(juan)}$`));
    for (const secret of [VALE.about, "Un libro", "Marisol"]) expect(html).not.toContain(secret);
  }
});

test("[profiles/only-yourself-can-write-your-profile#one-organizer-with-two-games]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const [first, second] = [await anasGame(accountId), await anasGame(accountId, { name: "Reyes" })];
  await wrote(second.vale.member, VALE);
  await open(page, `/games/${second.id}/people/${second.vale.member}`, "Vale");
  const html = await (await page.goto(`/games/${first.id}/people/${second.vale.member}`))!.text();
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(page).toHaveURL(new RegExp(`/games/${first.id}$`));
  expect(html).not.toContain(VALE.about);
});

test("[profiles/only-yourself-can-write-your-profile#pages-with-a-profile-stay-private]", async ({ page }) => {
  const { juan, vale } = await anasGame(await account());
  await join(page, juan.path);
  const home = homeOf(juan);
  for (const [path, title] of [["profile", "Tu perfil"], [`people/${vale.member}`, "Vale"], ["choice", "Con quién no querés que te toque"]] as const) {
    const answer = await page.goto(`${home}/${path}`);
    await expect(heading(page)).toHaveText(title);
    expect(answer!.headers()).toMatchObject({ "cache-control": "private, no-store", "x-robots-tag": "noindex", "referrer-policy": "same-origin" });
  }
});

test("[profiles/only-yourself-can-write-your-profile#a-device-that-was-replaced]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await wrote(juan.member, { about: "Antes" });
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await typeAbout(his.page, homeOf(juan), "Tarde");
  await replaceJuan(page, id);
  await save(his.page);
  await expect(heading(his.page)).toHaveText(DEAD);
  expect((await written(juan.member)).about).toBe("Antes");
  await his.context.close();
});

test("[profiles/only-yourself-can-write-your-profile#a-signed-out-organizer]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  const ana = await organizerOf(id);
  await wrote(ana, { about: "Antes" });
  await typeAbout(page, `/games/${id}`, "Tarde");
  await signOutElsewhere(accountId);
  await save(page);
  await expect(page).toHaveURL(/\/sign-in$/);
  expect((await written(ana)).about).toBe("Antes");
});

test("[exclusions/failures-with-exclusions#losing-access-while-choosing]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await openChoice(his.page, homeOf(juan));
  await mark(his.page, ["Vale"]);
  await replaceJuan(page, id);
  await save(his.page);
  await expect(heading(his.page)).toHaveText(DEAD);
  expect(await storedChoice(juan.member)).toEqual({});
  await openSuggestions(page, id);
  await pick(page, "Juan", "Vale");
  await signOutElsewhere(accountId);
  await suggest(page);
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(await storedPairs(id)).toEqual([]);
  await his.context.close();
});
