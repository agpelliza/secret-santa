// How long to keep a game, and when it is deleted, on the pages (data-retention, tasks 2.1 to 2.3).
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { deletion, expectError, fillNewGame, gameOf, heading, inDays, KEEP, open, storedGames, today } from "../support/games";
import { anasGame, join, otherDevice } from "../support/links";
import { dueOn } from "../support/retention";

const SOON = "Con ese tiempo se borraría enseguida. Elegí más tiempo, o borralo ahora.";
const keep = (page: Page) => page.getByLabel(KEEP);
const keepFor = (page: Page, time: string) => keep(page).selectOption({ label: time }, { timeout: 5000 });
const save = (page: Page) => page.getByRole("button", { name: "Guardar" }).click();
const says = (page: Page, date: string, months: number) => expect(page.getByText(deletion(date, months), { exact: true })).toBeVisible();
const kept = async (id: string) => (await db()`select keep_months as months, to_char(delete_on, 'YYYY-MM-DD') as due from app.games where id = ${id}::uuid`)[0];

test("[games/create-a-game#how-long-to-keep-it]", async ({ page, context }) => {
  await signedInDevice(context);
  await fillNewGame(page);
  await expect(keep(page).locator("option:checked")).toHaveText("1 año");
  await expect(keep(page).locator("option")).toHaveText(["1 mes", "3 meses", "6 meses", "1 año", "2 años"]);
  await expect(keep(page)).toHaveAccessibleDescription("Después se borra solo, con todo lo que tiene.");
  await keepFor(page, "3 meses");
  // A problem elsewhere doesn't lose it.
  await page.getByLabel("Tu nombre").fill("");
  await page.getByRole("button", { name: "Crear juego" }).click();
  await expectError(page, "Tu nombre", "Escribí tu nombre.");
  await expect(keep(page).locator("option:checked")).toHaveText("3 meses");
  await page.getByLabel("Tu nombre").fill("Ana");
  await page.getByRole("button", { name: "Crear juego" }).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
  await says(page, inDays(30), 3);
});

for (const [what, tamper] of [
  ["5 years", (field: HTMLSelectElement) => { field.selectedOptions[0]!.value = "60"; }],
  ["not saying", (field: HTMLSelectElement) => { field.removeAttribute("name"); }],
] as const) {
  test(`[games/create-a-game#a-time-that-isn-t-offered] ${what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    await fillNewGame(page);
    await keep(page).evaluate(tamper, undefined, { timeout: 5000 });
    await page.getByRole("button", { name: "Crear juego" }).click();
    await expectError(page, KEEP, "Elegí cuánto guardarlo.");
    await expect(keep(page)).toBeFocused();
    await expect(keep(page)).toHaveValue("");
    await expect(page.getByLabel("Nombre del juego")).toHaveValue("Navidad en familia");
    expect(await storedGames(accountId)).toHaveLength(0);
    // Choosing one of the list is enough to go on.
    await keepFor(page, "6 meses");
    await page.getByRole("button", { name: "Crear juego" }).click();
    await says(page, inDays(30), 6);
  });
}

test("[games/create-a-game#how-long-to-keep-it] before the scripts load", async ({ browser }) => {
  const { context, page } = await otherDevice(browser, { javaScriptEnabled: false });
  await signedInDevice(context);
  await fillNewGame(page, { you: "" });
  await keepFor(page, "2 años");
  await page.getByRole("button", { name: "Crear juego" }).click();
  await expectError(page, "Tu nombre", "Escribí tu nombre.");
  await expect(keep(page).locator("option:checked")).toHaveText("2 años");
  await page.getByLabel("Tu nombre").fill("Ana");
  await page.getByRole("button", { name: "Crear juego" }).click();
  await says(page, inDays(30), 24);
  await context.close();
});

test("[games/edit-the-game-s-details#keep-it-for-less-time]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await expect(keep(page).locator("option:checked")).toHaveText("1 año");
  await keepFor(page, "6 meses");
  await save(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await says(page, inDays(30), 6);
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await expect(keep(page).locator("option:checked")).toHaveText("6 meses");
});

test("[games/edit-the-game-s-details#a-time-that-already-passed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { date: inDays(-61) });
  const before = await kept(id);
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await keepFor(page, "1 mes");
  await save(page);
  await expectError(page, KEEP, SOON);
  await expect(keep(page)).toHaveAccessibleDescription(/Después se borra solo, con todo lo que tiene\./);
  await expect(keep(page).locator("option:checked")).toHaveText("1 mes");
  await expect(keep(page)).toBeFocused();
  expect(await kept(id)).toEqual(before);
});

test("[games/edit-the-game-s-details#edit-on-the-last-day]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await dueOn(db(), id, today());
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await page.getByLabel("Nombre del juego").fill("Navidad pasada");
  await save(page);
  await expect(heading(page)).toHaveText("Navidad pasada");
  expect((await kept(id))!.due).toBe(today());
});

test("[data-retention/show-when-a-game-will-be-deleted#where-the-date-is-shown] [data-retention/show-when-a-game-will-be-deleted#the-date-moves]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const juans = await otherDevice(browser);
  await join(juans.page, juan.path);
  await says(juans.page, inDays(30), 12);
  await page.goto("/games");
  await says(page, inDays(30), 12);
  await page.getByRole("link", { name: /Navidad en familia/ }).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
  await says(page, inDays(30), 12);

  await open(page, `/games/${id}/edit`, "Editar el juego");
  await keepFor(page, "1 mes");
  await save(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await says(page, inDays(30), 1);
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(heading(page)).toHaveText("Mis juegos");
  await says(page, inDays(30), 1);
  await juans.page.reload();
  await says(juans.page, inDays(30), 1);
  await juans.context.close();
});

test("[data-retention/show-when-a-game-will-be-deleted#the-date-moves] as it is written", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { date: "2026-12-24" });
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(page.getByText("Se borra: viernes, 24 de diciembre de 2027", { exact: true })).toBeVisible();
  await db()`update app.games set keep_months = 1 where id = ${id}::uuid`;
  await page.reload();
  await expect(page.getByText("Se borra: domingo, 24 de enero de 2027", { exact: true })).toBeVisible();
});
