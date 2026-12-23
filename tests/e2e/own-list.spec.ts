// Drawing with the organizer's own list, and what everyone is told about it.
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, db, signedInDevice } from "../support/e2e";
import { aim, gameOf, heading, open } from "../support/games";
import { anasGame, join, linkOf } from "../support/links";
import { deviceOf, pairs, pick, SEPARATE, sent, setPlays, suggest, suggested, takeBack } from "../support/exclusions";
import {
  alert, ASK, CANT, chose, DONE, drawn, drawNow, drawOwn, expectFair, GAME, LAST_TIME, neutral, neverSays, openDraw, openGame, openOwn, OWN, pairsIn, requestOf, says, see, triedBefore, tryAgain,
} from "../support/draw";

const THREE = { people: ["Juan", "Vale"] };
const FOUR = { people: ["Juan", "Vale", "Pedro"] };
const OWN_WAY = "Sortear con mi lista";
const TOLD = "Ana sorteó con su propia lista, sin tener en cuenta lo que eligió cada persona.";
const ownWay = (page: Page) => page.locator("main").getByRole("link", { name: OWN_WAY });

test("[draw/draw-with-the-organizer-s-own-list#decide-alone]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  await openDraw(page, id);
  await drawNow(page);
  await expect(alert(page)).toHaveText(CANT);
  await ownWay(page).click();
  await expect(heading(page)).toHaveText(OWN);
  await says(page,
    "Se tiene en cuenta solo tu lista, no lo que eligió cada persona. A alguien le puede tocar una persona que no quería.",
    "Tu lista está vacía: a cualquiera le puede tocar cualquiera.",
    "Si alguien cambió lo que eligió, probá antes el sorteo común.",
    "Cada persona va a ver en su página que sorteaste con tu lista. Contales vos por qué.",
    "Después no vas a poder agregar ni quitar personas, ni sortear de nuevo.");
  await drawOwn(page);
  await expect(heading(page)).toHaveText(GAME);
  await says(page, DONE);
  expectFair(await pairsIn(id), ["Ana", "Juan", "Vale"]);
});

test("[draw/draw-with-the-organizer-s-own-list#change-the-list-on-the-way]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await triedBefore(id);
  await openOwn(page, id);
  await page.getByRole("link", { name: "Cambiar la lista" }).click();
  await expect(heading(page)).toHaveText(SEPARATE);
  await pick(page, "Ana (vos)", "Pedro");
  await suggest(page);
  await expect(page.getByText("Listo, sugeriste separar a Ana (vos) y Pedro.")).toBeVisible();
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(heading(page)).toHaveText(OWN);
  await expect(page.locator("main").getByRole("listitem")).toHaveText(["Ana (vos) y Pedro"]);
  await neverSays(page, "Tu lista está vacía");
});

test("[draw/draw-with-the-organizer-s-own-list#before-an-ordinary-draw-was-tried]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  const plain = async () => {
    await expect(heading(page)).toHaveText(ASK);
    await expect(alert(page)).toHaveCount(0);
    await neverSays(page, LAST_TIME, "lista", "No se puede", "sin nadie");
    expect(await pairsIn(id)).toEqual({});
  };
  await page.goto(`/games/${id}/draw/own`);
  await plain();
  // The request, from a game of hers where the page does open.
  const other = await gameOf(accountId, THREE);
  await triedBefore(other);
  await openOwn(page, other);
  await aim(page, "game", id);
  await drawOwn(page);
  await expect(page).toHaveURL(new RegExp(`/games/${id}/draw$`));
  await plain();
});

test("[draw/draw-with-the-organizer-s-own-list#come-back-another-day]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  await openDraw(page, id);
  await drawNow(page);
  await expect(alert(page)).toHaveText(CANT);
  await openGame(page, id);
  await page.getByRole("link", { name: "Sortear" }).click();
  await expect(heading(page)).toHaveText(ASK);
  await says(page, LAST_TIME, "La primera vez, alguna de estas personas se quedaba sin nadie a quien regalarle: Juan y Vale.");
  await expect(ownWay(page)).toHaveAttribute("href", `/games/${id}/draw/own`);
  const all = async () => [await sent(page, `/games/${id}/draw`, ASK), await page.locator("body").innerText()];
  const before = await all();
  await chose(id, "Juan", []);
  expect(await all()).toEqual(before);
});

test("[draw/draw-with-the-organizer-s-own-list#come-back-with-no-names-stored]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await suggested(id, "Juan", "Vale");
  await openDraw(page, id);
  await drawNow(page);
  await expect(alert(page)).toHaveText("No se puede sortear con tus sugerencias.");
  await openGame(page, id);
  await page.getByRole("link", { name: "Sortear" }).click();
  await expect(heading(page)).toHaveText(ASK);
  await says(page, LAST_TIME);
  await neverSays(page, "La primera vez", "Juan", "Vale");
  await expect(ownWay(page)).toBeVisible();
});

test("[draw/draw-with-the-organizer-s-own-list#the-list-can-t-be-done-either]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await suggested(id, "Juan", "Vale");
  await openDraw(page, id);
  await drawNow(page);
  await expect(alert(page)).toHaveText("No se puede sortear con tus sugerencias.");
  await ownWay(page).click();
  await expect(heading(page)).toHaveText(OWN);
  for (let time = 0; time < 2; time++) {
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), drawOwn(page)]);
    await expect(alert(page)).toHaveText("Con tu lista no se puede sortear.");
    await says(page, "Alguna de estas personas se queda sin nadie a quien regalarle: Juan y Vale.");
    await expect(page.getByRole("button", { name: OWN_WAY })).toBeVisible();
  }
  expect(await pairsIn(id)).toEqual({});
});

test("[draw/draw-with-the-organizer-s-own-list#everyone-is-told]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, FOUR);
  await triedBefore(id);
  await suggested(id, "Vale", "Pedro");
  const his = await deviceOf(browser, juan);
  await openOwn(page, id);
  await drawOwn(page);
  await expect(heading(page)).toHaveText(GAME);
  const hers = "Sorteaste con tu lista, sin tener en cuenta lo que eligió cada persona. Cada persona lo ve en su página.";
  await says(page, hers);
  await see(page);
  await says(page, "Le regalás a", hers);
  const third = await deviceOf(browser, await linkOf(id, "Pedro"));
  for (const { page: phone, home } of [his, third]) {
    await open(phone, home, GAME);
    await says(phone, DONE, TOLD);
    await see(phone);
    await says(phone, "Le regalás a", TOLD);
  }
  await Promise.all([his.done(), third.done()]);
});

test("[draw/draw-with-the-organizer-s-own-list#the-list-stays-with-those-it-names]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await suggested(id, "Vale", "Pedro");
  await drawn(id, { Ana: "Vale", Vale: "Juan", Juan: "Pedro", Pedro: "Ana" }, true);
  await join(page, juan.path);
  const all = async () => {
    const html = await sent(page, `/play/${juan.member}`, GAME);
    const answered = page.waitForResponse((r) => r.request().method() === "POST");
    await see(page);
    const answer = await neutral(await (await answered).text(), id);
    await says(page, "Le regalás a", TOLD);
    return [html, answer, await page.locator("body").innerText()];
  };
  const before = await all();
  // As if the list had been empty, or had held himself.
  await db()`delete from app.suggestions where game_id = ${id}::uuid`;
  expect(await all()).toEqual(before);
  await suggested(id, "Juan", "Ana");
  expect(await all()).toEqual(before);
});

test("[draw/draw-with-the-organizer-s-own-list#nothing-to-tell-after-an-ordinary-draw]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  await openDraw(page, id);
  await drawNow(page);
  await expect(alert(page)).toHaveText(CANT);
  await chose(id, "Juan", []);
  await tryAgain(page);
  await expect(heading(page)).toHaveText(GAME);
  await neverSays(page, "lista");
  const his = await deviceOf(browser, juan);
  const html = await sent(his.page, his.home, GAME);
  await says(his.page, DONE);
  await neverSays(his.page, "lista");
  // The same as if no try had failed.
  await db()`update app.games set stuck = false, named = null where id = ${id}::uuid`;
  await db()`update app.members set left_out = false where game_id = ${id}::uuid`;
  expect(await sent(his.page, his.home, GAME)).toBe(html);
  // And not the same as when it was drawn with the list.
  await db()`update app.games set own_list = true where id = ${id}::uuid`;
  expect(await sent(his.page, his.home, GAME)).not.toBe(html);
  await his.done();
});

test("[exclusions/suggest-who-to-separate#opened-to-decide-alone]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await triedBefore(id);
  await suggested(id, "Juan", "Vale");
  await openOwn(page, id);
  await page.getByRole("link", { name: "Cambiar la lista" }).click();
  await expect(heading(page)).toHaveText(SEPARATE);
  await says(page, "En tu sorteo, estas parejas valen aunque alguien las haya quitado. Las dos personas las ven, como cualquier sugerencia tuya.");
  await neverSays(page, "Sirve, por ejemplo, para una pareja.");
  await takeBack(page, "Juan y Vale");
  await expect(pairs(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(heading(page)).toHaveText(OWN);
  await says(page, "Tu lista está vacía");
});

test("a request to draw with the list is refused as any other when the game changed", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await triedBefore(id);
  await openOwn(page, id);
  const send = await requestOf(page, drawOwn);
  await setPlays(id, false);
  expect(await send(context)).toContain(`/games/${id}`);
  expect(await pairsIn(id)).toEqual({});
  await page.goto(`/games/${id}/draw/own`);
  await expect(page).toHaveURL(new RegExp(`/games/${id}$`));
});
