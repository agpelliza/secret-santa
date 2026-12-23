import { expect, test } from "../support/test";
import { account, db, signedInDevice } from "../support/e2e";
import { gameOf, heading, open, row } from "../support/games";
import { box, CHOICE, choose, deviceOf, expectChoice, LEAVE_ONE, listed, mark, NOBODY_ELSE, openChoice, openSuggestions, pairs, SEPARATE, storedChoice, suggested, takeBack } from "../support/exclusions";
import { anasGame, join, linkOf } from "../support/links";
import { follow, homeOf, save, wrote } from "../support/profiles";

const SAVED = "Guardamos tu elección.";
const WITH_PEDRO = { people: ["Juan", "Vale", "Pedro"] };
const remove = (game: string, name: string) => db()`delete from app.members where game_id = ${game}::uuid and name = ${name}`;
const add = (game: string, name: string) => db()`insert into app.members (game_id, name) values (${game}::uuid, ${name})`;

test("[exclusions/choose-who-not-to-be-drawn-with#mark-someone]", async ({ page }) => {
  const { juan } = await anasGame(await account(), WITH_PEDRO);
  await join(page, juan.path);
  await follow(page, CHOICE);
  await expect(heading(page)).toHaveText(CHOICE);
  expect(await listed(page)).toEqual(["Ana", "Vale", "Pedro"]);
  await box(page, "Pedro").check();
  await save(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(page.getByRole("status")).toHaveText(SAVED);
  await expect(page).toHaveURL(new RegExp(homeOf(juan)));
  await follow(page, CHOICE);
  await expect(heading(page)).toHaveText(CHOICE);
  expect(await listed(page)).toEqual(["Ana", "Vale", "Pedro*"]);
});

test("[exclusions/choose-who-not-to-be-drawn-with#the-organizer-marks-someone]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId, WITH_PEDRO);
  await open(page, `/games/${id}`, "Navidad en familia");
  await follow(page, CHOICE);
  await expect(page.getByText("No les vas a regalar, ni te van a regalar a vos. Nadie ve lo que elegís.", { exact: true })).toBeVisible();
  // That the organizer finds out is for the others to know.
  await expect(page.locator("main")).not.toContainText("se entera");
  await box(page, "Pedro").check();
  await save(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(page.getByRole("status")).toHaveText(SAVED);
  await expectChoice(page, `/games/${id}`, ["Juan", "Vale", "Pedro*"]);
  await openSuggestions(page, id);
  await expect(pairs(page)).toHaveCount(0);
});

test("[exclusions/choose-who-not-to-be-drawn-with#see-a-suggestion]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, WITH_PEDRO);
  await suggested(id, "Juan", "Vale");
  await suggested(id, "Pedro", "Ana");
  const [his, hers] = [await deviceOf(browser, juan), await deviceOf(browser, vale)];
  await expectChoice(his.page, his.home, ["Ana", "Vale* (Lo sugirió Ana)", "Pedro"]);
  await expectChoice(hers.page, hers.home, ["Ana", "Juan* (Lo sugirió Ana)", "Pedro"]);
  await expectChoice(page, `/games/${id}`, ["Juan", "Vale", "Pedro* (Lo sugeriste vos)"]);
  await Promise.all([his.done(), hers.done()]);
});

test("[exclusions/choose-who-not-to-be-drawn-with#remove-a-suggestion]", async ({ page, browser }) => {
  const { id, juan, vale } = await anasGame(await account(), WITH_PEDRO);
  await suggested(id, "Juan", "Vale");
  await join(page, juan.path);
  const hers = await deviceOf(browser, vale);
  await openChoice(page, homeOf(juan));
  await box(page, "Vale").uncheck();
  await save(page);
  await expect(page.getByRole("status")).toHaveText(SAVED);
  await expectChoice(page, homeOf(juan), ["Ana", "Vale (Lo sugirió Ana)", "Pedro"]);
  await expectChoice(hers.page, hers.home, ["Ana", "Juan* (Lo sugirió Ana)", "Pedro"]);
  await hers.done();
});

test("[exclusions/choose-who-not-to-be-drawn-with#suggested-after-choosing]", async ({ page, browser }) => {
  const { id, juan, vale } = await anasGame(await account(), WITH_PEDRO);
  await join(page, juan.path);
  await choose(page, homeOf(juan), ["Pedro"]);
  await suggested(id, "Juan", "Vale");
  const hers = await deviceOf(browser, vale);
  await expectChoice(page, homeOf(juan), ["Ana", "Vale (Lo sugirió Ana)", "Pedro*"]);
  await expectChoice(hers.page, hers.home, ["Ana", "Juan* (Lo sugirió Ana)", "Pedro"]);
  await hers.done();
});

test("[exclusions/choose-who-not-to-be-drawn-with#suggested-while-choosing]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), WITH_PEDRO);
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await add(id, "Luz");
  await suggested(id, "Juan", "Luz");
  await box(page, "Pedro").check();
  await save(page);
  await expect(page.getByRole("status")).toHaveText(SAVED);
  await expectChoice(page, homeOf(juan), ["Ana", "Vale", "Pedro*", "Luz* (Lo sugirió Ana)"]);
});

test("[exclusions/choose-who-not-to-be-drawn-with#suggested-while-choosing] and refused", async ({ page }) => {
  const { id, juan } = await anasGame(await account());
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await mark(page, ["Ana", "Vale"]);
  await add(id, "Luz");
  await suggested(id, "Juan", "Luz");
  await save(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText(LEAVE_ONE);
  expect(await listed(page)).toEqual(["Ana*", "Vale*", "Luz* (Lo sugirió Ana)"]);
});

test("[exclusions/choose-who-not-to-be-drawn-with#taken-back-after-choosing]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, WITH_PEDRO);
  await suggested(id, "Juan", "Vale");
  const [his, hers] = [await deviceOf(browser, juan), await deviceOf(browser, vale)];
  await openChoice(his.page, his.home);
  await save(his.page);
  await expect(his.page.getByRole("status")).toHaveText(SAVED);
  await openSuggestions(page, id);
  await takeBack(page, "Juan y Vale");
  await expect(pairs(page)).toHaveCount(0);
  await expectChoice(his.page, his.home, ["Ana", "Vale*", "Pedro"]);
  await expectChoice(hers.page, hers.home, ["Ana", "Juan", "Pedro"]);
  await Promise.all([his.done(), hers.done()]);
});

test("[exclusions/choose-who-not-to-be-drawn-with#what-the-page-explains]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await expect(page.getByText("No les vas a regalar, ni te van a regalar a vos. Nadie ve lo que elegís, tampoco Ana.", { exact: true })).toBeVisible();
  await expect(page.getByText("Si desmarcás a alguien, puede que igual no te toque: la otra persona también elige.")).toBeVisible();
  await expect(page.getByText("Si con lo que eligen todos no se puede sortear, Ana se entera, ve una vez quiénes se quedan sin nadie y puede deducir algo de lo que eligieron. También puede sortear sin tener en cuenta lo que eligió cada persona, y en ese caso la página de cada una lo dice.", { exact: true })).toBeVisible();
});

test("[exclusions/choose-who-not-to-be-drawn-with#everyone-marked]", async ({ page }) => {
  const { juan } = await anasGame(await account(), WITH_PEDRO);
  await join(page, juan.path);
  await choose(page, homeOf(juan), ["Pedro"]);
  await openChoice(page, homeOf(juan));
  await mark(page, ["Ana", "Vale", "Pedro"]);
  await save(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText(LEAVE_ONE);
  await expect(page.getByRole("group", { name: "Marcá a quienes no" })).toHaveAccessibleDescription(LEAVE_ONE);
  await expect(box(page, "Ana")).toBeFocused();
  expect(await listed(page)).toEqual(["Ana*", "Vale*", "Pedro*"]);
  await expectChoice(page, homeOf(juan), ["Ana", "Vale", "Pedro*"]);
});

test("[exclusions/choose-who-not-to-be-drawn-with#nobody-else-yet]", async ({ page }) => {
  const id = await gameOf(await account(), { plays: false, people: ["Juan"] });
  const juan = await linkOf(id, "Juan");
  await join(page, juan.path);
  await follow(page, CHOICE);
  await expect(page.getByText(NOBODY_ELSE)).toBeVisible();
  await expect(page.locator("main input, main button")).toHaveCount(0);
});

test("[exclusions/choose-who-not-to-be-drawn-with#the-list-changed-meanwhile]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), WITH_PEDRO);
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await remove(id, "Vale");
  await add(id, "Luz");
  await mark(page, ["Vale", "Pedro"]);
  await save(page);
  await expect(page.getByRole("status")).toHaveText(SAVED);
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
  await expectChoice(page, homeOf(juan), ["Ana", "Pedro*", "Luz"]);
});

test("[exclusions/choose-who-not-to-be-drawn-with#the-only-one-unmarked-left-meanwhile]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), { people: ["Juan", "Vale", "Pedro", "Luz"] });
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await mark(page, ["Ana", "Vale", "Pedro"]);
  await remove(id, "Luz");
  await save(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText(LEAVE_ONE);
  await expect(box(page, "Luz")).toHaveCount(0);
  expect(await listed(page)).toEqual(["Ana*", "Vale*", "Pedro*"]);
  expect(await storedChoice(juan.member)).toEqual({});
  // And once one is unmarked, it is saved.
  await box(page, "Ana").uncheck();
  await save(page);
  await expect(page.getByRole("status")).toHaveText(SAVED);
});

test("[exclusions/choose-who-not-to-be-drawn-with#everybody-left-meanwhile]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), { plays: false });
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await remove(id, "Vale");
  await save(page);
  await expect(page.getByText(NOBODY_ELSE)).toBeVisible();
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(LEAVE_ONE)).toHaveCount(0);
  expect(await storedChoice(juan.member)).toEqual({});
});

test("[exclusions/choose-who-not-to-be-drawn-with#everyone-left-is-marked]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), { ...WITH_PEDRO, plays: false });
  await join(page, juan.path);
  await choose(page, homeOf(juan), ["Vale"]);
  await remove(id, "Pedro");
  await expectChoice(page, homeOf(juan), ["Vale*"]);
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
});

test("[games/the-game-s-page#ways-into-profiles-and-exclusions]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  for (const [way, title] of [["Tu perfil", "Tu perfil"], [CHOICE, CHOICE], [SEPARATE, SEPARATE]] as const) {
    await open(page, `/games/${id}`, "Navidad en familia");
    await follow(page, way);
    await expect(heading(page)).toHaveText(title);
    await follow(page, "Volver");
    await expect(heading(page)).toHaveText("Navidad en familia");
  }
  await row(page, "Juan").getByRole("link").click();
  await expect(heading(page)).toHaveText("Juan");
});

test("[personal-links/the-participant-s-page#what-a-participant-can-do]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  const ways = async () => {
    for (const name of ["Tu perfil", CHOICE]) await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  };
  await expect(page.getByText("Si querés, contá algo de vos: ayuda a quien te toque.")).toBeVisible();
  await ways();
  await wrote(juan.member, { about: "Hola" });
  await page.reload();
  await expect(page.getByText("Tu perfil ya está a la vista de todos.")).toBeVisible();
  await expect(page.getByText("Si querés, contá algo de vos")).toHaveCount(0);
  await ways();
});

test("choosing works before the page's scripts load", async ({ browser }) => {
  const { juan } = await anasGame(await account(), WITH_PEDRO);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  for (const name of ["Ana", "Vale", "Pedro"]) await box(page, name).check();
  await save(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText(LEAVE_ONE);
  for (const name of ["Ana", "Vale", "Pedro"]) await expect(box(page, name)).toBeChecked();
  await box(page, "Ana").uncheck();
  await save(page);
  await expect(page.getByRole("status")).toHaveText(SAVED);
  expect(await storedChoice(juan.member)).toEqual({ Ana: false, Vale: true, Pedro: true });
  await context.close();
});
