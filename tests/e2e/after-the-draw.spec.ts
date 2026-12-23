// What closes once a game is drawn, also from pages that were already open.
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, db, signedInDevice } from "../support/e2e";
import { gameOf, heading, inDays, inWords, open, options, storedNames } from "../support/games";
import { anasGame, join } from "../support/links";
import { mark, openChoice, openSuggestions, pick, SEPARATE, setPlays, storedChoice, storedPairs, suggest, suggested, takeBack } from "../support/exclusions";
import { homeOf, organizerOf, save } from "../support/profiles";
import { alert, chose, CLOSED, drawn, GAME, neverSays, openGame, pairsIn, says, triedBefore } from "../support/draw";

const FOUR = { people: ["Juan", "Vale", "Pedro"] };
const RING = { Ana: "Juan", Juan: "Vale", Vale: "Pedro", Pedro: "Ana" };
const EVERYONE = ["Ana", "Juan", "Vale", "Pedro"];
const WHO_PLAYS = "El sorteo ya se hizo, así que no se puede cambiar quién juega.";
const playsBox = (page: Page) => page.getByLabel("Yo también participo");

/** The game's page is open, and says why nothing changed. */
async function closed(page: Page) {
  await expect(heading(page)).toHaveText(GAME);
  await expect(alert(page)).toHaveText(CLOSED);
}

test("[participants/the-list-closes-with-the-draw#after-the-draw]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await openGame(page, id);
  await options(page, "Juan");
  await expect(page.getByRole("dialog").getByRole("button")).toHaveText(["Hacer un link nuevo", "Quitar del juego", "Cancelar"]);
  await drawn(id, RING);
  await openGame(page, id);
  await expect(page.getByRole("link", { name: "Agregar personas" })).toHaveCount(0);
  await options(page, "Juan");
  await expect(page.getByRole("dialog").getByRole("button")).toHaveText(["Hacer un link nuevo", "Cancelar"]);
  await expect(page.getByRole("dialog")).not.toContainText("Se borran");
});

test("[participants/the-list-closes-with-the-draw#adding-from-an-open-page]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await open(page, `/games/${id}/people/new`, "Agregar personas");
  await page.getByLabel("Nombres").fill("Luz");
  await drawn(id, RING);
  await page.getByRole("button", { name: "Agregar" }).click();
  await closed(page);
  await neverSays(page, "Luz");
  expect(await storedNames(id)).toEqual(EVERYONE);
});

test("[participants/the-list-closes-with-the-draw#removing-from-an-open-page]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await openGame(page, id);
  await options(page, "Juan");
  await drawn(id, RING);
  await page.getByRole("dialog").getByRole("button", { name: "Quitar del juego" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await closed(page);
  await expect(page.getByRole("link", { name: "Agregar personas" })).toHaveCount(0);
  expect(await storedNames(id)).toEqual(EVERYONE);
  expect(await pairsIn(id)).toEqual(RING);
});

test("[participants/the-list-closes-with-the-draw#opening-the-page-to-add-people]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await drawn(id, RING);
  await page.goto(`/games/${id}/people/new`);
  await closed(page);
});

test("[exclusions/exclusions-close-with-the-draw#choosing-after-the-draw]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await join(page, juan.path);
  await chose(id, "Juan", ["Ana"]);
  await openChoice(page, homeOf(juan));
  await drawn(id, RING);
  await mark(page, ["Pedro"]);
  await save(page);
  await closed(page);
  await expect(page).toHaveURL(new RegExp(`${homeOf(juan)}\\?closed`));
  await page.goto(`${homeOf(juan)}/choice`);
  await closed(page);
  expect(await storedChoice(juan.member)).toEqual({ Ana: true, Vale: false, Pedro: false });
});

test("[exclusions/exclusions-close-with-the-draw#the-organizer-chooses-or-suggests-after-the-draw]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await triedBefore(id);
  await suggested(id, "Juan", "Vale");
  const [adds, takes, addsToList, takesFromList] = [await context.newPage(), await context.newPage(), await context.newPage(), await context.newPage()];
  await openChoice(page, `/games/${id}`);
  await mark(page, ["Pedro"]);
  for (const tab of [adds, takes]) await openSuggestions(tab, id);
  for (const tab of [addsToList, takesFromList]) await open(tab, `/games/${id}/suggestions?from=draw`, SEPARATE);
  await drawn(id, RING);
  await save(page);
  await closed(page);
  for (const tab of [adds, addsToList]) {
    await pick(tab, "Vale", "Pedro");
    await suggest(tab);
    await closed(tab);
  }
  for (const tab of [takes, takesFromList]) {
    await takeBack(tab, "Juan y Vale");
    await closed(tab);
  }
  for (const path of ["choice", "suggestions", "suggestions?from=draw"]) {
    await page.goto(`/games/${id}/${path}`);
    await closed(page);
  }
  expect(await storedPairs(id)).toEqual(["Juan y Vale"]);
  expect(await storedChoice(await organizerOf(id))).toEqual({});
});

test("[games/edit-the-game-s-details#edit-after-the-draw]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await drawn(id, RING);
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await says(page, WHO_PLAYS);
  await expect(playsBox(page)).toHaveCount(0);
  await page.getByLabel("Nombre del juego").fill("Reyes");
  await page.getByLabel("Tu nombre").fill("Anita");
  await page.getByLabel("Fecha de entrega de los regalos").fill(inDays(40));
  await save(page);
  await expect(heading(page)).toHaveText("Reyes");
  await says(page, `Entrega: ${inWords(inDays(40))}`, "Anita (vos)", "Organizás y jugás", "Juegan 4 personas");
  expect(await pairsIn(id)).toEqual({ Anita: "Juan", Juan: "Vale", Vale: "Pedro", Pedro: "Anita" });
});

test("[games/edit-the-game-s-details#stop-playing-from-an-open-form]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await drawn(id, RING);
  await page.getByLabel("Nombre del juego").fill("Reyes");
  await playsBox(page).uncheck();
  await save(page);
  await expect(alert(page)).toHaveText(WHO_PLAYS);
  await expect(page.getByLabel("Nombre del juego")).toHaveValue("Reyes");
  await expect(playsBox(page)).toHaveCount(0);
  const [stored] = await db()`select g.name, m.plays from app.games g join app.members m on m.game_id = g.id and m.organizer where g.id = ${id}::uuid`;
  expect(stored).toEqual({ name: GAME, plays: true });
  // The form no longer asks, so the rest can be saved.
  await save(page);
  await expect(heading(page)).toHaveText("Reyes");
  expect(await pairsIn(id)).toEqual(RING);
});

test("a choice saved after its organizer stopped playing and the game was drawn says that it closed", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await openChoice(page, `/games/${id}`);
  await mark(page, ["Pedro"]);
  await setPlays(id, false);
  await drawn(id, { Juan: "Vale", Vale: "Pedro", Pedro: "Juan" });
  await save(page);
  await closed(page);
});
