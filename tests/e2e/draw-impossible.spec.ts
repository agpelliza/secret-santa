// What the organizer sees when the draw can't be done.
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { gameOf, heading, removeSomeone } from "../support/games";
import { setPlays, suggested } from "../support/exclusions";
import { alert, CANT, CAUSE, chose, drawn, drawNow, expectFair, GAME, LAST_TIME, neutral, neverSays, openDraw, openGame, pairsIn, says, STILL_CANT, tryAgain } from "../support/draw";
import { copied, given, noClipboard, shareMenu } from "../support/share";

const THREE = { people: ["Juan", "Vale"] };
const FOUR = { people: ["Juan", "Vale", "Pedro"] };
const ONE = (name: string) => `${name} se queda sin nadie a quien regalarle.`;
const SOME = (names: string) => `Alguna de estas personas se queda sin nadie a quien regalarle: ${names}.`;
const REVIEW = "Hola. Todavía no puedo hacer el sorteo de «Navidad en familia», porque con lo que eligió cada persona alguien se queda sin nadie a quien regalarle. ¿Podés abrir tu link y revisar «Con quién no querés que te toque»?";
const askThem = (page: Page) => page.getByRole("button", { name: "Mandar mensaje" });
const way = (page: Page, name: string) => page.locator("main").getByRole("link", { name });

/** Opens the page that asks, taps, and waits for what it says. */
async function refused(page: Page, game: string, text = CANT) {
  await openDraw(page, game);
  await drawNow(page);
  await expect(alert(page)).toHaveText(text);
  expect(await pairsIn(game)).toEqual({});
}

test("[draw/say-when-the-draw-can-t-be-done#one-person-is-left-with-nobody]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale", "Pedro", "Luz"] });
  for (const name of ["Ana", "Juan", "Vale", "Luz"]) await chose(id, name, ["Pedro"]);
  await refused(page, id);
  await says(page, ONE("Pedro"), CAUSE("eligió"));
  await expect(heading(page)).toBeFocused();
  for (const [name, path] of [["A quiénes separar", "suggestions"], ["Con quién no querés que te toque", "choice"], ["Sortear con mi lista", "draw/own"]] as const) {
    await expect(way(page, name)).toHaveAttribute("href", `/games/${id}/${path}`);
  }
  await expect(page.getByRole("button", { name: "Sortear", exact: true })).toHaveCount(0);
});

test("[draw/say-when-the-draw-can-t-be-done#several-people-could-be-left-with-nobody]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  await refused(page, id);
  await says(page, SOME("Juan y Vale"), CAUSE("eligieron"));
});

test("[draw/say-when-the-draw-can-t-be-done#it-still-can-t-be-done]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  // Ana's own mark isn't enough to stop the draw by itself, and she takes it back too.
  for (const name of ["Ana", "Juan", "Vale"]) await chose(id, name, ["Pedro"]);
  await refused(page, id);
  await says(page, ONE("Pedro"));
  await chose(id, "Ana", []);
  await chose(id, "Juan", ["Vale", "Pedro"]);
  await chose(id, "Vale", ["Juan", "Pedro"]);
  await chose(id, "Pedro", ["Juan", "Vale"]);
  await tryAgain(page);
  await expect(alert(page)).toHaveText(STILL_CANT);
  await says(page, "La primera vez, Pedro se quedaba sin nadie a quien regalarle.");
  await neverSays(page, "Juan", "Vale", "Puede ser por");
  await expect(askThem(page)).toBeVisible();
  expect(await pairsIn(id)).toEqual({});
});

test("[draw/say-when-the-draw-can-t-be-done#someone-named-was-removed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale", "Pedro", "Luz"] });
  for (const name of ["Juan", "Vale", "Luz"]) await chose(id, name, ["Pedro"]);
  await chose(id, "Pedro", ["Ana"]);
  await refused(page, id);
  await says(page, ONE("Pedro"));
  await chose(id, "Juan", ["Vale", "Luz"]);
  await chose(id, "Vale", ["Luz"]);
  await openGame(page, id);
  await removeSomeone(page, "Pedro");
  await expect(page.getByText("Quitamos a Pedro.")).toBeVisible();
  await refused(page, id, STILL_CANT);
  await neverSays(page, "La primera vez", "Pedro", "Juan", "Vale", "Luz");
});

test("[draw/say-when-the-draw-can-t-be-done#several-were-named]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const first = await gameOf(accountId, THREE);
  await chose(first, "Juan", ["Vale"]);
  await refused(page, first);
  await tryAgain(page);
  await expect(alert(page)).toHaveText(STILL_CANT);
  await says(page, "La primera vez, alguna de estas personas se quedaba sin nadie a quien regalarle: Juan y Vale.");

  const second = await gameOf(accountId, THREE);
  await chose(second, "Juan", ["Ana"]);
  await refused(page, second);
  await says(page, SOME("Ana (vos) y Juan"));
  await setPlays(second, false);
  await db()`insert into app.members (game_id, name) values (${second}::uuid, 'Pedro')`;
  await db()`insert into app.links (member_id) select id from app.members where game_id = ${second}::uuid and name = 'Pedro'`;
  await chose(second, "Juan", ["Vale", "Pedro"]);
  await chose(second, "Vale", ["Pedro"]);
  await tryAgain(page);
  await expect(alert(page)).toHaveText(STILL_CANT);
  const left = "La primera vez, Juan era una de las personas que podían quedarse sin nadie a quien regalarle.";
  await says(page, left);
  await openDraw(page, second);
  await says(page, LAST_TIME, left);
  await neverSays(page, "Ana (vos)");
});

test("[draw/say-when-the-draw-can-t-be-done#the-organizer-is-one-of-them]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Ana"]);
  await refused(page, id);
  await says(page, SOME("Ana (vos) y Juan"));
});

test("[draw/say-when-the-draw-can-t-be-done#the-organizer-made-it-impossible]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const first = await gameOf(accountId, THREE);
  await chose(first, "Ana", ["Juan"]);
  await refused(page, first, "No se puede sortear con tus sugerencias y lo que elegiste vos.");
  await says(page, SOME("Ana (vos) y Juan"));
  await neverSays(page, "Puede ser por");
  await expect(way(page, "A quiénes separar")).toBeVisible();
  await expect(way(page, "Con quién no querés que te toque")).toBeVisible();
  await expect(askThem(page)).toHaveCount(0);

  const second = await gameOf(accountId, { ...FOUR, plays: false });
  await suggested(second, "Juan", "Vale");
  await refused(page, second, "No se puede sortear con tus sugerencias.");
  await says(page, SOME("Juan y Vale"));
  await expect(way(page, "A quiénes separar")).toBeVisible();
  await expect(way(page, "Con quién no querés que te toque")).toHaveCount(0);
  await expect(askThem(page)).toHaveCount(0);
});

test("[draw/say-when-the-draw-can-t-be-done#nothing-says-who-chose]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const answers = [];
  for (const marks of [{ Juan: ["Vale"] }, { Vale: ["Juan"] }, { Juan: ["Vale"], Vale: ["Juan"] }]) {
    const id = await gameOf(accountId, THREE);
    for (const [name, marked] of Object.entries(marks)) await chose(id, name, marked);
    await openDraw(page, id);
    const [answer] = await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), drawNow(page)]);
    const sent = await neutral(await answer.text(), id);
    await expect(alert(page)).toHaveText(CANT);
    answers.push({ sent, shown: await page.locator("body").innerText() });
  }
  expect(answers[0]!.sent).toContain("Juan");
  expect(answers[1]).toEqual(answers[0]);
  expect(answers[2]).toEqual(answers[0]);
});

test("[draw/say-when-the-draw-can-t-be-done#ask-them-to-review-it]", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  const [copies, neither] = [await context.newPage(), await context.newPage()];
  await shareMenu(page, "pick");
  await shareMenu(copies, null);
  await shareMenu(neither, null);
  await noClipboard(neither);
  await refused(page, id);
  await askThem(page).click();
  await expect.poll(() => given(page)).toEqual([REVIEW]);
  await expect(page.locator("main").getByRole("status")).toHaveCount(0);
  await refused(copies, id, STILL_CANT);
  await askThem(copies).click();
  await expect(copies.locator("main").getByRole("status")).toHaveText("Copiamos el mensaje. Pegalo donde quieras mandarlo.");
  expect(await copied(copies)).toBe(REVIEW);
  await refused(neither, id, STILL_CANT);
  await askThem(neither).click();
  await expect(neither.getByLabel("Copiá este mensaje y mandalo:")).toHaveValue(REVIEW);
});

test("[draw/say-when-the-draw-can-t-be-done#draw-once-it-was-reviewed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  await refused(page, id);
  await chose(id, "Juan", []);
  await tryAgain(page);
  await expect(heading(page)).toHaveText(GAME);
  expectFair(await pairsIn(id), ["Ana", "Juan", "Vale"]);
});

test("[draw/say-when-the-draw-can-t-be-done#no-hint-before-trying]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  const paths = ["", "/draw", "/draw/own"].map((path) => `/games/${id}${path}`);
  const everything = async () => {
    const all = [];
    for (const path of paths) all.push(await neutral(await (await page.goto(path))!.text(), id), await page.locator("body").innerText());
    return all;
  };
  const before = await everything();
  expect(before[3]).toContain("Juegan 3 personas. El sorteo respeta lo que eligió cada una.");
  await chose(id, "Juan", ["Vale"]);
  expect(await everything()).toEqual(before);
  // Once she tries, it does say so.
  await refused(page, id);
  await openDraw(page, id);
  await says(page, LAST_TIME);
});

test("a game drawn meanwhile opens its page, though this one said that it couldn't be done", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, THREE);
  await chose(id, "Juan", ["Vale"]);
  await refused(page, id);
  await drawn(id, { Ana: "Juan", Juan: "Vale", Vale: "Ana" }, true);
  await tryAgain(page);
  await expect(heading(page)).toHaveText(GAME);
  await expect(page.locator("main .note")).toHaveCount(0);
});
