// Drawing a game, from the page that asks first.
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { gameOf, heading, open, removeSomeone } from "../support/games";
import { ASK, DONE, drawn, drawNow, expectFair, GAME, joined, JUST_DONE, neverSays, openDraw, openGame, pairsIn, says } from "../support/draw";

const FOUR = { people: ["Juan", "Vale", "Pedro"] };
const EVERYONE = ["Ana", "Juan", "Vale", "Pedro"];
const NOBODY_YET = /Todavía no entr/;

test("[draw/run-the-draw#draw-a-game]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await openGame(page, id);
  await page.getByRole("link", { name: "Sortear" }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText(ASK);
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  await expect(page.locator("main").getByRole("status")).toHaveText(JUST_DONE);
  await says(page, DONE);
  expectFair(await pairsIn(id), EVERYONE);
});

test("[draw/run-the-draw#what-the-page-says-first]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await joined(id, "Juan");
  await openDraw(page, id);
  await says(page,
    "Juegan 4 personas. El sorteo respeta lo que eligió cada una.",
    "Todavía no entraron 2 personas. Participan igual, y van a ver a quién le regalan cuando entren con su link.",
    "Cada persona ve solo a quién le regala. Nadie ve el resto, tampoco vos.",
    "Después no vas a poder agregar ni quitar personas, ni sortear de nuevo.");
  expect(await pairsIn(id)).toEqual({});
});

test("[draw/run-the-draw#everyone-has-joined]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await joined(id, "Juan", "Vale", "Pedro");
  await openDraw(page, id);
  await neverSays(page, NOBODY_YET);
});

test("[draw/run-the-draw#one-person-hasn-t-joined]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await joined(id, "Juan", "Vale");
  await openDraw(page, id);
  await says(page, "Todavía no entró 1 persona. Participa igual, y va a ver a quién le regala cuando entre con su link.");
});

test("[draw/run-the-draw#three-people-play]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  const three = "Como son 3, al ver a quién le regala cada persona puede deducir el resto.";
  await openDraw(page, id);
  await says(page, three);
  await open(page, `/games/${id}/people/new`, "Agregar personas");
  await page.getByLabel("Nombres").fill("Pedro");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(heading(page)).toHaveText(GAME);
  await openDraw(page, id);
  await says(page, "Juegan 4 personas.");
  await neverSays(page, "deducir");
});

test("[draw/run-the-draw#not-enough-people-yet]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  // Three in the game, of whom two play.
  for (const id of [await gameOf(accountId, { people: ["Juan"] }), await gameOf(accountId, { plays: false, people: ["Juan", "Vale"] })]) {
    await openGame(page, id);
    await expect(page.getByRole("link", { name: "Agregar personas" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sortear" })).toHaveCount(0);
    for (const path of ["draw", "draw/own"]) {
      await page.goto(`/games/${id}/${path}`);
      await expect(page).toHaveURL(new RegExp(`/games/${id}$`));
      await says(page, "Hacen falta al menos 3 para jugar.");
    }
  }
  // Where three play, the address does open it.
  await openDraw(page, await gameOf(accountId, { people: ["Juan", "Vale"] }));
});

test("[draw/run-the-draw#someone-left-before-drawing]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await openDraw(page, id);
  const tab = await context.newPage();
  await openGame(tab, id);
  await removeSomeone(tab, "Juan");
  await expect(tab.getByRole("status")).toHaveText("Quitamos a Juan.");
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  await says(page, "Hacen falta al menos 3 para jugar.");
  await expect(page.locator("main .note")).toHaveCount(0);
  expect(await pairsIn(id)).toEqual({});
});

test("[draw/run-the-draw#an-organizer-who-doesn-t-play]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { ...FOUR, plays: false });
  await openDraw(page, id);
  await says(page, "Juegan 3 personas.");
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  await says(page, DONE);
  await expect(page.getByRole("button", { name: "Avisarles a todos" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ver a quién le regalás" })).toHaveCount(0);
  expectFair(await pairsIn(id), ["Juan", "Vale", "Pedro"]);
});

test("[draw/run-the-draw#drawn-in-another-tab]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  const tab = await context.newPage();
  await openDraw(page, id);
  await openDraw(tab, id);
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  const before = await pairsIn(id);
  expectFair(before, EVERYONE);
  await drawNow(tab);
  await expect(heading(tab)).toHaveText(GAME);
  await says(tab, DONE);
  await expect(tab.locator("main").getByRole("alert")).toHaveCount(0);
  expect(await pairsIn(id)).toEqual(before);
});

test("[draw/run-the-draw#going-back-after-drawing]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await openGame(page, id);
  await page.getByRole("link", { name: "Sortear" }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText(ASK);
  await drawNow(page);
  await expect(page.getByText(JUST_DONE)).toBeVisible();
  await page.goBack();
  const plain = async () => {
    await expect(heading(page)).toHaveText(GAME);
    await expect(page.getByText(JUST_DONE)).toHaveCount(0);
    await says(page, DONE);
    await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
    await expect(page.locator("main").getByRole("status")).toHaveCount(0);
  };
  await plain();
  await page.goto(`/games/${id}/draw/own`);
  await plain();
});

test("[games/the-game-s-page#ready-to-draw]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  await openGame(page, id);
  const [ready, add] = [page.getByRole("link", { name: "Sortear" }), page.getByRole("link", { name: "Agregar personas" })];
  await expect(add).toBeVisible();
  await expect(ready).toHaveCount(0);
  await add.click();
  await page.getByLabel("Nombres").fill("Vale");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(heading(page)).toHaveText(GAME);
  await expect(ready).toBeVisible();
  await expect(add).toBeVisible();
});

test("words in the address say nothing about a draw that wasn't made", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await drawn(id, { Ana: "Juan", Juan: "Vale", Vale: "Pedro", Pedro: "Ana" });
  for (const [word, text] of [["drawn", JUST_DONE], ["closed", "ya no se puede cambiar"]] as const) {
    await open(page, `/games/${id}?${word}`, GAME);
    await says(page, text);
  }
  await db()`delete from secret.pairs where game_id = ${id}::uuid`;
  await db()`update app.games set drawn_at = null where id = ${id}::uuid`;
  for (const word of ["drawn", "closed"]) {
    await open(page, `/games/${id}?${word}`, GAME);
    await expect(page.locator("main .note")).toHaveCount(0);
  }
});
