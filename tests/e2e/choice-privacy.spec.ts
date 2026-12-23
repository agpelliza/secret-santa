import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, db, SESSION_COOKIE, signedInDevice } from "../support/e2e";
import { aim, gameOf, heading, open, removeSomeone, signOutElsewhere } from "../support/games";
import { anasGame, DEAD, join, linkOf } from "../support/links";
import {
  box, choose, deviceOf, expectChoice, LEAVE_ONE, listed, mark, NEW_LINK_NOTE, newLinkFor, openChoice, openSuggestions, pagesOf, pagesOfOrganizer, pairs, pick, sent,
  setPlays, storedChoice, storedPairs, suggest, suggested, takeBack,
} from "../support/exclusions";
import { homeOf, organizerOf, save } from "../support/profiles";

const WITH_PEDRO = { people: ["Juan", "Vale", "Pedro"] };
const NOT_FOUND = "No encontramos esta página";
/** What the server sends for each page. */
async function everything(page: Page, paths: string[]): Promise<Record<string, string>> {
  const all: Record<string, string> = {};
  for (const path of paths) all[path] = await sent(page, path);
  return all;
}
/** An action's answer, without the id Next.js gives each request, and whatever order its rows came in. */
const rows = (answer: string) => answer.replace(/"[\w-]{21}[hmv]"|"b":"[\w-]+"/g, "").split("\n").sort();
const note = (page: Page) => page.getByText(NEW_LINK_NOTE);

test("[exclusions/choices-are-private#nobody-else-sees-a-choice]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, WITH_PEDRO);
  const pedro = await linkOf(id, "Pedro");
  const ana = await organizerOf(id);
  await suggested(id, "Juan", "Vale");
  const [his, hers, third] = [await deviceOf(browser, juan), await deviceOf(browser, vale), await deviceOf(browser, pedro)];
  const views: [Page, string[]][] = [
    [hers.page, pagesOf(vale, [ana, juan.member, pedro.member])],
    [third.page, pagesOf(pedro, [ana, juan.member, vale.member])],
    [page, pagesOfOrganizer(id, [juan.member, vale.member, pedro.member])],
  ];
  const before = [];
  for (const [view, paths] of views) before.push(await everything(view, paths));
  const own = await sent(his.page, `${his.home}/choice`);
  await choose(his.page, his.home, ["Pedro"]);
  for (const [i, [view, paths]] of views.entries()) expect(await everything(view, paths)).toEqual(before[i]);
  // Juan himself does see it.
  expect(await sent(his.page, `${his.home}/choice`)).not.toBe(own);
  expect(await listed(his.page)).toEqual(["Ana", "Vale (Lo sugirió Ana)", "Pedro*"]);
  await Promise.all([his.done(), hers.done(), third.done()]);
});

test("[exclusions/choices-are-private#a-suggestion-stays-with-those-it-names]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, WITH_PEDRO);
  const pedro = await linkOf(id, "Pedro");
  const [his, third] = [await deviceOf(browser, juan), await deviceOf(browser, pedro)];
  const paths = pagesOf(pedro, [await organizerOf(id), juan.member, vale.member]);
  const before = await everything(third.page, paths);
  await openSuggestions(page, id);
  await pick(page, "Juan", "Vale");
  await suggest(page);
  await expect(pairs(page)).toHaveText(["Juan y Vale"]);
  expect(await everything(third.page, paths)).toEqual(before);
  await expectChoice(his.page, his.home, ["Ana", "Vale* (Lo sugirió Ana)", "Pedro"]);
  await Promise.all([his.done(), third.done()]);
});

test("[exclusions/choices-are-private#a-new-link-doesn-t-show-the-choice]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, WITH_PEDRO);
  const old = await deviceOf(browser, juan);
  await choose(old.page, old.home, ["Pedro"]);
  const { page: phone, home, done } = await newLinkFor(page, browser, id, "Juan");
  await openChoice(phone, home);
  expect(await listed(phone)).toEqual(["Ana", "Vale", "Pedro"]);
  await expect(note(phone)).toBeVisible();
  expect(await storedChoice(juan.member)).toEqual({ Ana: false, Vale: false, Pedro: true });
  // What the server sends doesn't change with what is stored, nor with whether anything is.
  const before = await sent(phone, `${home}/choice`);
  expect(before).toContain(NEW_LINK_NOTE);
  await db()`update app.choices set marked = not marked where member_id = ${juan.member}::uuid`;
  expect(await sent(phone, `${home}/choice`)).toBe(before);
  await db()`delete from app.choices where member_id = ${juan.member}::uuid`;
  expect(await sent(phone, `${home}/choice`)).toBe(before);
  await old.page.goto(`${old.home}/choice`);
  await expect(heading(old.page)).toHaveText(DEAD);
  await Promise.all([old.done(), done()]);
});

test("[exclusions/choices-are-private#a-new-link-when-nothing-was-saved]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, WITH_PEDRO);
  const old = await deviceOf(browser, juan);
  await openChoice(old.page, old.home);
  await expect(note(old.page)).toHaveCount(0);
  const { page: phone, home, done } = await newLinkFor(page, browser, id, "Juan");
  await openChoice(phone, home);
  expect(await listed(phone)).toEqual(["Ana", "Vale", "Pedro"]);
  await expect(note(phone)).toBeVisible();
  await Promise.all([old.done(), done()]);
});

test("[exclusions/choices-are-private#choose-again-with-a-new-link]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, WITH_PEDRO);
  const old = await deviceOf(browser, juan);
  await choose(old.page, old.home, ["Pedro"]);
  const { page: phone, home, done } = await newLinkFor(page, browser, id, "Juan");
  await choose(phone, home, ["Vale"]);
  await expectChoice(phone, home, ["Ana", "Vale*", "Pedro"]);
  await expect(note(phone)).toHaveCount(0);
  expect(await storedChoice(juan.member)).toEqual({ Ana: false, Vale: true, Pedro: false });
  await Promise.all([old.done(), done()]);
});

test("[exclusions/choices-are-private#a-refused-choice-with-a-new-link]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, WITH_PEDRO);
  const old = await deviceOf(browser, juan);
  await choose(old.page, old.home, ["Pedro"]);
  const { page: phone, home, done } = await newLinkFor(page, browser, id, "Juan");
  const refused = async () => {
    await openChoice(phone, home);
    await mark(phone, ["Ana", "Vale", "Pedro"]);
    const [answer] = await Promise.all([phone.waitForResponse((r) => r.request().method() === "POST"), save(phone)]);
    await expect(phone.locator("main").getByRole("alert")).toHaveText(LEAVE_ONE);
    return { shown: await phone.locator("body").innerText(), sent: rows(await answer.text()) };
  };
  const before = await refused();
  expect(await storedChoice(juan.member)).toEqual({ Ana: false, Vale: false, Pedro: true });
  // The same as if he had never saved.
  await db()`delete from app.choices where member_id = ${juan.member}::uuid`;
  expect(await refused()).toEqual(before);
  await Promise.all([old.done(), done()]);
});

test("[exclusions/choices-are-private#opening-someone-else-s-choice]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const mine = await anasGame(accountId, { name: "Otro juego", organizer: "Sol" });
  await suggested(mine.id, "Juan", "Vale");
  const { id, juan, vale } = await anasGame(await account(), WITH_PEDRO);
  await suggested(id, "Juan", "Vale");
  const hers = await deviceOf(browser, vale);
  await openChoice(hers.page, hers.home);
  const answer = await hers.page.goto(`${homeOf(juan)}/choice`);
  await expect(heading(hers.page)).toHaveText(DEAD);
  const answers = [await answer!.text()];
  for (const path of ["choice", "suggestions"]) {
    await open(page, `/games/${mine.id}/${path}`, path === "choice" ? "Con quién no querés que te toque" : "A quiénes separar");
    answers.push(await (await page.goto(`/games/${id}/${path}`))!.text());
    await expect(heading(page)).toHaveText(NOT_FOUND);
  }
  for (const html of answers) for (const name of ["Juan", "Ana", "Pedro", "Navidad"]) expect(html, name).not.toContain(name);
  // Requests about Ana's game, from a page of one's own.
  await openSuggestions(page, mine.id);
  await aim(page, "game", id);
  await page.locator("main select").evaluateAll((selects, people) => selects.forEach((select, i) => {
    const option = (select as HTMLSelectElement).options[1]!;
    option.value = people[i]!;
    option.selected = true;
  }), [vale.member, (await linkOf(id, "Pedro")).member]);
  await suggest(page);
  await expect(heading(page)).toHaveText(NOT_FOUND);
  const [pair] = await db()`select id from app.suggestions where game_id = ${id}::uuid`;
  for (const game of [id, mine.id]) {
    await openSuggestions(page, mine.id);
    await aim(page, "game", game);
    await aim(page, "undo", pair!.id as string);
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), takeBack(page, "Juan y Vale")]);
    await expect(game === id ? heading(page) : page.getByRole("status")).toHaveText(game === id ? NOT_FOUND : /^Quitamos/);
  }
  expect(await storedPairs(id)).toEqual(["Juan y Vale"]);
  expect(await storedPairs(mine.id)).toEqual(["Juan y Vale"]);
  await hers.done();
});

test("[exclusions/choices-are-private#choosing-for-someone-else]", async ({ page, context, browser }) => {
  const { accountId, email } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, WITH_PEDRO);
  await suggested(id, "Juan", "Vale");
  const [his, hers] = [await deviceOf(browser, juan), await deviceOf(browser, vale)];
  await choose(his.page, his.home, ["Pedro"]);
  const before = await storedChoice(juan.member);
  for (const [view, home] of [[hers.page, hers.home], [page, `/games/${id}`]] as const) {
    await openChoice(view, home);
    await mark(view, []);
    await aim(view, "home", homeOf(juan));
    await save(view);
    await expect(heading(view)).toHaveText(DEAD);
    expect(await storedChoice(juan.member)).toEqual(before);
  }
  // The organizer's requests, from a browser that by then holds only Vale's link.
  await hers.done();
  const again = await linkOf(id, "Vale");
  await db()`update app.links set device_hash = null where id = ${again.id}::uuid`;
  await context.clearCookies({ name: SESSION_COOKIE });
  await join(page, again.path);
  for (const change of [async () => { await pick(page, "Vale", "Pedro"); await suggest(page); }, () => takeBack(page, "Juan y Vale")]) {
    await signedInDevice(context, email);
    await openSuggestions(page, id);
    await signOutElsewhere(accountId);
    await change();
    await expect(page).toHaveURL(/\/sign-in$/);
  }
  expect(await storedPairs(id)).toEqual(["Juan y Vale"]);
  await his.done();
});

test("[exclusions/choices-are-private#another-game-s-people]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, WITH_PEDRO);
  const stranger = (await linkOf(await gameOf(await account(), { name: "Otro juego", people: ["Marisol"] }), "Marisol")).member;
  const his = await deviceOf(browser, juan);
  for (const [view, home, member] of [[his.page, his.home, juan.member], [page, `/games/${id}`, await organizerOf(id)]] as const) {
    await openChoice(view, home);
    await view.locator("label.check", { hasText: "Vale" }).evaluate((label, to) => {
      const known = label.querySelector("input")!.value;
      document.querySelectorAll<HTMLInputElement>(`main input[value="${known}"]`).forEach((input) => { input.value = to; });
    }, stranger);
    await box(view, "Vale").check();
    await save(view);
    await expect(view.getByRole("status")).toHaveText("Guardamos tu elección.");
    expect(await view.content()).not.toContain("Marisol");
    expect(Object.keys(await storedChoice(member))).not.toContain("Marisol");
  }
  await openSuggestions(page, id);
  await pick(page, "Juan", "Vale");
  await page.getByLabel("La otra").evaluate((select, to) => { (select as HTMLSelectElement).selectedOptions[0]!.value = to; }, stranger);
  await suggest(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText("Una de esas personas ya no juega.");
  expect(await page.content()).not.toContain("Marisol");
  expect(await db()`select 1 from app.choices where other_id = ${stranger}::uuid`).toHaveLength(0);
  expect(await db()`select 1 from app.suggestions where ${stranger}::uuid in (one_id, other_id)`).toHaveLength(0);
  await his.done();
});

test("[exclusions/exclusions-follow-the-people#the-organizer-stops-playing]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, WITH_PEDRO);
  const home = `/games/${id}`;
  const [his, hers] = [await deviceOf(browser, juan), await deviceOf(browser, vale)];
  await choose(his.page, his.home, ["Ana"]);
  await choose(page, home, ["Pedro"]);
  await suggested(id, "Ana", "Vale");
  await suggested(id, "Pedro", "Ana");
  await openSuggestions(page, id);
  await expect(pairs(page)).toHaveText(["Ana (vos) y Vale", "Pedro y Ana (vos)"]);
  await setPlays(id, false);
  await expectChoice(his.page, his.home, ["Vale", "Pedro"]);
  await save(his.page);
  await expect(his.page.getByRole("status")).toHaveText("Guardamos tu elección.");
  await expectChoice(hers.page, hers.home, ["Juan", "Pedro"]);
  await openSuggestions(page, id);
  await expect(pairs(page)).toHaveCount(0);
  await expect(page.getByLabel("Una persona").locator("option")).toHaveText(["Elegí a alguien", "Juan", "Vale", "Pedro"]);
  await open(page, home, "Navidad en familia");
  await expect(page.getByRole("link", { name: "A quiénes separar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Con quién no querés que te toque" })).toHaveCount(0);
  await open(page, `${home}/choice`, "Navidad en familia");
  await setPlays(id, true);
  await expectChoice(his.page, his.home, ["Ana*", "Vale", "Pedro"]);
  await expectChoice(page, home, ["Juan", "Vale (Lo sugeriste vos)", "Pedro* (Lo sugeriste vos)"]);
  await openSuggestions(page, id);
  await expect(pairs(page)).toHaveText(["Ana (vos) y Vale", "Pedro y Ana (vos)"]);
  await Promise.all([his.done(), hers.done()]);
});

test("[exclusions/exclusions-follow-the-people#a-suggestion-not-shown-while-the-organizer-didn-t-play]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), WITH_PEDRO);
  await suggested(id, "Ana", "Juan");
  await setPlays(id, false);
  await join(page, juan.path);
  await choose(page, homeOf(juan), ["Pedro"]);
  await setPlays(id, true);
  await expectChoice(page, homeOf(juan), ["Ana* (Lo sugirió Ana)", "Vale", "Pedro*"]);
});

test("[exclusions/exclusions-follow-the-people#the-organizer-stops-playing-while-someone-chooses]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), WITH_PEDRO);
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await mark(page, ["Ana", "Pedro"]);
  await setPlays(id, false);
  await save(page);
  await expect(page.getByRole("status")).toHaveText("Guardamos tu elección.");
  await setPlays(id, true);
  await expectChoice(page, homeOf(juan), ["Ana*", "Vale", "Pedro*"]);
});

test("[exclusions/exclusions-follow-the-people#a-new-link-while-the-organizer-doesn-t-play]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, WITH_PEDRO);
  const old = await deviceOf(browser, juan);
  await choose(old.page, old.home, ["Ana"]);
  await setPlays(id, false);
  const { page: phone, home, done } = await newLinkFor(page, browser, id, "Juan");
  await choose(phone, home, ["Pedro"]);
  await openChoice(phone, home);
  await expect(note(phone)).toHaveCount(0);
  await setPlays(id, true);
  await expectChoice(phone, home, ["Ana", "Vale", "Pedro*"]);
  await expect(note(phone)).toBeVisible();
  expect(await storedChoice(juan.member)).toEqual({ Ana: true, Vale: false, Pedro: true });
  await Promise.all([old.done(), done()]);
});

test("[exclusions/exclusions-follow-the-people#remove-someone-excluded]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, WITH_PEDRO);
  const pedro = await linkOf(id, "Pedro");
  const [his, hers, third] = [await deviceOf(browser, juan), await deviceOf(browser, vale), await deviceOf(browser, pedro)];
  await choose(his.page, his.home, ["Vale"]);
  await choose(hers.page, hers.home, ["Pedro"]);
  await suggested(id, "Vale", "Pedro");
  await expectChoice(third.page, third.home, ["Ana", "Juan", "Vale* (Lo sugirió Ana)"]);
  await open(page, `/games/${id}`, "Navidad en familia");
  await removeSomeone(page, "Vale");
  await expect(page.getByRole("status")).toHaveText("Quitamos a Vale.");
  await expectChoice(his.page, his.home, ["Ana", "Pedro"]);
  await expectChoice(third.page, third.home, ["Ana", "Juan"]);
  await openSuggestions(page, id);
  await expect(pairs(page)).toHaveCount(0);
  expect(await db()`select 1 from app.choices where ${vale.member}::uuid in (member_id, other_id)`).toHaveLength(0);
  expect(await db()`select 1 from app.suggestions where ${vale.member}::uuid in (one_id, other_id)`).toHaveLength(0);
  await Promise.all([his.done(), hers.done(), third.done()]);
});
