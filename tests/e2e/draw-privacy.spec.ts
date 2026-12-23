// Who gives to whom stays with the giver: what everyone else is shown, sent and able to ask for.
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, signedInDevice } from "../support/e2e";
import { aim, gameOf, heading, open, options } from "../support/games";
import { anasGame, DEAD, join, linkOf, otherDevice } from "../support/links";
import { deviceOf, pagesOf, pagesOfOrganizer, sent } from "../support/exclusions";
import { homeOf, organizerOf } from "../support/profiles";
import { DONE, drawn, drawNow, drawOwn, expectSignIn, GAME, neutral, openDraw, openGame, openOwn, pairsIn, recipient, requestOf, says, see, triedBefore } from "../support/draw";

const FOUR = { people: ["Juan", "Vale", "Pedro"] };
const RING = { Ana: "Juan", Juan: "Vale", Vale: "Pedro", Pedro: "Ana" };
const NOT_FOUND = "No encontramos esta página";

/** What the server sends for each page, without the game's own ids. */
async function everything(page: Page, paths: string[], game: string): Promise<string[]> {
  const all = [];
  for (const path of paths) all.push(await neutral(await sent(page, path), game));
  return all;
}

test("[draw/nobody-sees-anyone-else-s#the-organizer-opens-everything]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const seen = [];
  // Ana gives to Pedro in both.
  for (const pairs of [{ Ana: "Pedro", Juan: "Vale", Vale: "Ana", Pedro: "Juan" }, { Ana: "Pedro", Juan: "Ana", Vale: "Juan", Pedro: "Vale" }]) {
    const { id, juan, vale } = await anasGame(accountId, FOUR);
    const his = await deviceOf(browser, juan);
    await drawn(id, pairs);
    const pedro = await linkOf(id, "Pedro");
    const paths = pagesOfOrganizer(id, [juan.member, vale.member, pedro.member]).filter((path) => path !== "/games");
    const all = await everything(page, [...paths, `/games/${id}/draw`, `/games/${id}/draw/own`, `/games/${id}?drawn`, `/games/${id}?closed`], id);
    await openGame(page, id);
    await options(page, "Juan");
    seen.push([...all, await page.locator("body").innerText()]);
    await open(his.page, his.home, GAME);
    await see(his.page);
    await expect(recipient(his.page)).toHaveText(pairs.Juan);
    await his.done();
  }
  expect(seen[0]!.join()).toContain(DONE);
  expect(seen[1]).toEqual(seen[0]);
});

test("[draw/nobody-sees-anyone-else-s#asking-for-someone-else-s]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  // Nobody else in the game is called as the person Juan gives to, so any sight of it is a leak.
  const id = await gameOf(accountId, { people: ["Juan", "Zoraida", "Pedro"] });
  const [juan, pedro] = [await linkOf(id, "Juan"), await linkOf(id, "Pedro")];
  const stranger = await anasGame(await account(), FOUR);
  await drawn(id, { Ana: "Juan", Juan: "Zoraida", Zoraida: "Pedro", Pedro: "Ana" });
  const [his, third, elsewhere, none] = [await deviceOf(browser, juan), await deviceOf(browser, pedro), await deviceOf(browser, stranger.juan), await otherDevice(browser)];
  const other = await otherDevice(browser);
  await signedInDevice(other.context);
  const send = await requestOf(his.page, see);
  for (const [who, as] of [["another person", third.page.context()], ["the organizer", context], ["another account", other.context], ["another game's device", elsewhere.page.context()], ["no link", none.context]] as const) {
    const answer = await send(as);
    expect(answer, who).not.toContain("Zoraida");
    expect(answer, who).toContain("/join");
  }
  // Juan's own device does get it.
  expect(await send(his.page.context())).toContain("Zoraida");
  // From a page of one's own, aimed at Juan's or at the organizer's.
  for (const home of [homeOf(juan), `/games/${id}`]) {
    await open(third.page, third.home, GAME);
    await aim(third.page, "home", home);
    await see(third.page);
    if (home.startsWith("/games")) await expectSignIn(third.page);
    else await expect(heading(third.page)).toHaveText(DEAD);
  }
  await openGame(page, id);
  await aim(page, "home", homeOf(juan));
  await see(page);
  await expect(heading(page)).toHaveText(DEAD);
  await Promise.all([his.done(), third.done(), elsewhere.done(), none.context.close(), other.context.close()]);
});

test("[draw/nobody-sees-anyone-else-s#another-account-draws]", async ({ page, context, browser }) => {
  const accountId = await account();
  const { id, juan } = await anasGame(accountId, FOUR);
  await triedBefore(id);
  const { accountId: another } = await signedInDevice(context);
  const theirs = await gameOf(another, FOUR);
  await triedBefore(theirs);
  const his = await deviceOf(browser, juan);
  for (const [path, openIt, press] of [["draw", openDraw, drawNow], ["draw/own", openOwn, drawOwn]] as const) {
    const html = await (await page.goto(`/games/${id}/${path}`))!.text();
    await expect(heading(page)).toHaveText(NOT_FOUND);
    expect(html).not.toContain("Juan");
    await openIt(page, theirs);
    await aim(page, "game", id);
    const send = await requestOf(page, press);
    await openIt(page, theirs);
    await aim(page, "game", id);
    await press(page);
    await expect(heading(page)).toHaveText(NOT_FOUND);
    await his.page.goto(`/games/${id}/${path}`);
    await expectSignIn(his.page);
    expect(await send(his.page.context())).toContain("/sign-in");
    expect(await pairsIn(id)).toEqual({});
    expect(await pairsIn(theirs)).toEqual({});
  }
  await his.done();
});

test("[draw/nobody-sees-anyone-else-s#who-has-looked-stays-private]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId, FOUR);
  const pedro = await linkOf(id, "Pedro");
  const ana = await organizerOf(id);
  await drawn(id, RING);
  const [his, hers, third] = [await deviceOf(browser, juan), await deviceOf(browser, vale), await deviceOf(browser, pedro)];
  const all = async () => [
    await everything(page, pagesOfOrganizer(id, [juan.member, vale.member, pedro.member]), id),
    await everything(hers.page, pagesOf(vale, [ana, juan.member, pedro.member]), id),
    await everything(third.page, pagesOf(pedro, [ana, juan.member, vale.member]), id),
  ];
  const before = await all();
  await see(his.page);
  await expect(recipient(his.page)).toHaveText("Vale");
  expect(await all()).toEqual(before);
  await Promise.all([his.done(), hers.done(), third.done()]);
});

test("no page holds a name that isn't the giver's own to see, once it was revealed", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await drawn(id, RING);
  await join(page, juan.path);
  await see(page);
  await says(page, "Le regalás a");
  expect(page.url()).toMatch(new RegExp(`${homeOf(juan)}(\\?joined)?$`));
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state]))).not.toContain("Vale");
});

test("revealing sends nothing else that says who it is, in a list longer than the screen", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const others = Array.from({ length: 14 }, (_, n) => `Gente ${n + 1}`);
  const { id, juan } = await anasGame(accountId, { people: ["Juan", "Vale", ...others] });
  const [last, beforeLast] = [others.at(-1)!, others.at(-2)!];
  await drawn(id, { Ana: last, Juan: beforeLast });
  const his = await deviceOf(browser, juan);
  await openGame(page, id);
  for (const [who, name] of [[page, last], [his.page, beforeLast]] as const) {
    const recipientId = (await linkOf(id, name)).member;
    const sent: string[] = [];
    who.on("request", (request) => sent.push(`${request.method()} ${request.url()} ${request.postData() ?? ""}`));
    await who.reload({ waitUntil: "networkidle" });
    // The browser asks beforehand for the pages of whoever is on screen, but not for this one.
    expect(sent.join()).toContain("/people/");
    expect(sent.join()).not.toContain(recipientId);
    sent.length = 0;
    await see(who);
    await expect(recipient(who)).toHaveText(name);
    await who.getByRole("link", { name: "Ver su perfil" }).hover();
    await who.waitForTimeout(1000);
    expect(sent.filter((one) => one.startsWith("POST"))).toHaveLength(1);
    expect(sent.join("\n")).not.toContain(recipientId);
  }
  await his.done();
});
