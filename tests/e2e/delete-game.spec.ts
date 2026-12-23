// Deleting a game by hand (data-retention, task 3.1).
import { randomUUID } from "node:crypto";
import { expect, test } from "../support/test";
import { account, db, dropCookie, SESSION_COOKIE, signedInDevice } from "../support/e2e";
import { aim, fillNewGame, gameOf, heading, open, signOutElsewhere, storedGames } from "../support/games";
import { backAtMyGames, confirm, DELETED, DRAW_TOO, NOT_THERE, openDelete, SURE } from "../support/deleting";
import { drawn } from "../support/draw";
import { anasGame, DEAD, join, otherDevice } from "../support/links";
import { ABOUT, save, written, wrote } from "../support/profiles";
import { idsOf, tablesWith } from "../support/retention";

const RING = { Ana: "Juan", Juan: "Vale", Vale: "Ana" };
const nothingLeft = async (ids: string[]) => expect(await tablesWith(db(), ids)).toEqual([]);

test("[data-retention/delete-a-game-now#before-the-draw] [data-retention/delete-a-game-now#confirm]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const ids = await idsOf(db(), id);
  await open(page, `/games/${id}`, "Navidad en familia");
  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByRole("link", { name: "Borrar el juego" }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText(SURE);
  for (const text of ["Navidad en familia", "Se borran las personas, lo que escribió cada una y todo lo demás del juego.", "Los links dejan de funcionar. No le avisamos a nadie, así que contales vos.", "No se puede deshacer."]) {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  await expect(page.locator("main")).not.toContainText("sorteo");
  // Opening it deletes nothing.
  expect(await storedGames(accountId)).toHaveLength(1);

  await confirm(page);
  await backAtMyGames(page, DELETED);
  await expect(page.getByText("Todavía no tenés juegos.")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await nothingLeft(ids);
  const juans = await otherDevice(browser);
  expect((await juans.page.goto(juan.path))!.status()).toBe(404);
  await expect(heading(juans.page)).toHaveText(DEAD);
  await juans.context.close();
  // Neither going back nor the game's address brings it back.
  await page.goto(`/games/${id}`);
  await expect(heading(page)).toHaveText("No encontramos esta página");
});

test("[data-retention/delete-a-game-now#after-the-draw]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await drawn(id, RING);
  const ids = await idsOf(db(), id);
  await openDelete(page, id);
  await expect(page.getByText(DRAW_TOO, { exact: true })).toBeVisible();
  await confirm(page);
  await backAtMyGames(page, DELETED);
  await nothingLeft(ids);
});

test("[data-retention/delete-a-game-now#change-your-mind]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  const before = await storedGames(accountId);
  for (const way of ["Cancelar", "Volver"]) {
    await openDelete(page, id);
    await page.getByRole("link", { name: way }).click();
    await expect(heading(page)).toHaveText("Editar el juego");
  }
  expect(await storedGames(accountId)).toEqual(before);
});

test("[data-retention/delete-a-game-now#someone-is-using-the-game]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const juans = await otherDevice(browser);
  await join(juans.page, juan.path);
  const home = juans.page.url();
  await juans.page.getByRole("link", { name: "Tu perfil" }).click();
  await juans.page.getByRole("link", { name: "Escribir sobre vos" }).click();
  await juans.page.getByLabel(ABOUT).fill("Me gusta leer");
  await openDelete(page, id);
  await confirm(page);
  await backAtMyGames(page, DELETED);
  await save(juans.page);
  await expect(heading(juans.page)).toHaveText(DEAD);
  expect(await written(juan.member)).toEqual({ about: null, wishes: [] });
  await juans.page.goto(home);
  await expect(heading(juans.page)).toHaveText(DEAD);
  await juans.context.close();
});

test("[data-retention/delete-a-game-now#already-deleted-in-another-tab]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  const second = await context.newPage();
  await openDelete(second, id);
  await openDelete(page, id);
  await confirm(page);
  await backAtMyGames(page, DELETED);
  await confirm(second);
  await backAtMyGames(second, NOT_THERE);
});

test("[data-retention/delete-a-game-now#someone-else-s-game]", async ({ page, context }) => {
  const theirs = await account();
  const { id: target, juan } = await anasGame(theirs);
  await wrote(juan.member, { about: "Me gusta leer" });
  await drawn(target, RING);
  const whole = async () => JSON.stringify([await storedGames(theirs), await idsOf(db(), target), await tablesWith(db(), await idsOf(db(), target)), await written(juan.member)]);
  const before = await whole();
  const { accountId } = await signedInDevice(context);
  const mine = await gameOf(accountId, { name: "Mío" });
  const answers: string[] = [];
  for (const id of [target, randomUUID(), "no-es-un-id"]) {
    expect((await page.goto(`/games/${id}/delete`))!.status()).toBe(404);
    await expect(heading(page)).toHaveText("No encontramos esta página");
    await openDelete(page, mine);
    await aim(page, "game", id);
    await confirm(page);
    await backAtMyGames(page, NOT_THERE);
    answers.push(await page.locator("body").innerText());
  }
  expect(new Set(answers).size).toBe(1);
  expect(await whole()).toBe(before);
  expect(await storedGames(accountId)).toHaveLength(1);
});

for (const { who, holds } of [{ who: "Juan's device", holds: true }, { who: "a device with nothing", holds: false }]) {
  test(`[data-retention/delete-a-game-now#a-participant-or-a-signed-out-device] ${who}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const { id, juan } = await anasGame(accountId);
    // The page is Ana's, and then the same browser stops being hers.
    await openDelete(page, id);
    await dropCookie(context, SESSION_COOKIE);
    if (holds) await join(await context.newPage(), juan.path);
    await confirm(page);
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(await storedGames(accountId)).toHaveLength(1);
    await page.goto(`/games/${id}/delete`);
    await expect(page).toHaveURL(/\/sign-in$/);
  });
}

test("[data-retention/delete-a-game-now#a-participant-or-a-signed-out-device] signed out from another device", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await openDelete(page, await gameOf(accountId));
  await signOutElsewhere(accountId);
  await confirm(page);
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(await storedGames(accountId)).toHaveLength(1);
});

test("[data-retention/delete-a-game-now#room-for-another-game]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const first = await gameOf(accountId, { name: "El primero" });
  for (let i = 0; i < 19; i++) await gameOf(accountId, { name: `Juego ${i}` });
  await openDelete(page, first);
  await confirm(page);
  await backAtMyGames(page, DELETED);
  await expect(page.getByRole("listitem")).toHaveCount(19);
  await fillNewGame(page, { name: "El nuevo" });
  await page.getByRole("button", { name: "Crear juego" }).click();
  await expect(heading(page)).toHaveText("El nuevo");
  expect(await storedGames(accountId)).toHaveLength(20);
});

test("[data-retention/delete-a-game-now#confirm-before-the-scripts-load]", async ({ browser }) => {
  const { context, page } = await otherDevice(browser, { javaScriptEnabled: false });
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await openDelete(page, id);
  await confirm(page);
  await backAtMyGames(page, DELETED);
  expect(await storedGames(accountId)).toHaveLength(0);
  await context.close();
});

test("[personal-links/links-that-don-t-work#replaced-removed-or-made-up] a deleted game's link says the same as a made-up one", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await openDelete(page, id);
  await confirm(page);
  await backAtMyGames(page, DELETED);
  const juans = await otherDevice(browser);
  const texts: string[] = [];
  for (const path of [juan.path, "/join/inventado"]) {
    expect((await juans.page.goto(path))!.status(), path).toBe(404);
    await expect(juans.page.getByText("Puede que esté incompleto, que haya uno más nuevo o que el juego se haya borrado. Fijate en tus mensajes, o preguntale a quien organiza el juego.")).toBeVisible();
    texts.push(await juans.page.locator("body").innerText());
  }
  expect(texts[1]).toBe(texts[0]);
  await juans.context.close();
});
