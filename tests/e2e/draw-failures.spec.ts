// What a person sees when the app fails, or the connection drops, around the draw.
import { expect, test } from "../support/test";
import { account, db, signedInDevice } from "../support/e2e";
import { gameOf, heading, signOutElsewhere, submitTwice } from "../support/games";
import { anasGame, calling, DEAD, join, OOPS, replaceLink, without } from "../support/links";
import { alert, ASK, drawn, drawNow, drawOwn, expectFair, expectHidden, expectSignIn, GAME, openDraw, openOwn, OWN, pairsIn, recipient, see, triedBefore } from "../support/draw";

const FOUR = { people: ["Juan", "Vale", "Pedro"] };
const EVERYONE = ["Ana", "Juan", "Vale", "Pedro"];
const RING = { Ana: "Juan", Juan: "Vale", Vale: "Pedro", Pedro: "Ana" };
const drawing = calling("draw(uuid, uuid, boolean)");
const revealing = calling("reveal(uuid, bytea, uuid)");
const reading = { take: "revoke select on app.games from app", back: "grant select on app.games to app" };

test("[draw/failures-with-the-draw#drawing-fails]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await triedBefore(id);
  const nothing = async () => {
    await expect(alert(page)).toHaveText(OOPS);
    expect(await pairsIn(id)).toEqual({});
    expect((await db()`select drawn_at from app.games where id = ${id}::uuid`)[0]!.drawn_at).toBeNull();
  };
  await openOwn(page, id);
  await without(drawing, async () => { await drawOwn(page); await nothing(); });
  await openDraw(page, id);
  await without(drawing, async () => { await drawNow(page); await nothing(); });
  // Halfway, too: the pairs are written and the game can't be marked as drawn.
  await db().unsafe(`create function app.draw_test_fail() returns trigger language plpgsql as $$ begin raise exception 'broken'; end $$;
    create trigger draw_test_fail before update of drawn_at on app.games for each row when (new.id = '${id}') execute function app.draw_test_fail()`);
  try {
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), drawNow(page)]);
    await nothing();
  } finally {
    await db().unsafe("drop trigger draw_test_fail on app.games; drop function app.draw_test_fail()");
  }
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  expectFair(await pairsIn(id), EVERYONE);
});

test("[draw/failures-with-the-draw#the-answer-is-lost-while-drawing]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await openDraw(page, id);
  await page.route("**/games/**", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch({ maxRedirects: 0 });
    await route.abort();
  });
  await drawNow(page);
  await expect(alert(page)).toHaveText(OOPS);
  const before = await pairsIn(id);
  expectFair(before, EVERYONE);
  await page.unroute("**/games/**");
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  expect(await pairsIn(id)).toEqual(before);
});

test("[draw/failures-with-the-draw#revealing-fails]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await drawn(id, RING);
  await join(page, juan.path);
  const nothing = async () => {
    await expect(alert(page)).toHaveText(OOPS);
    await expectHidden(page);
  };
  await without(revealing, async () => { await see(page); await nothing(); });
  await page.reload();
  await page.route("**/play/**", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await see(page);
  await nothing();
  await page.unroute("**/play/**");
  await see(page);
  await expect(recipient(page)).toHaveText("Vale");
  await expect(alert(page)).toHaveCount(0);
});

test("[draw/failures-with-the-draw#pressing-draw-twice]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  let sent = 0;
  await page.route("**/games/**", async (route) => {
    if (route.request().method() === "POST") {
      sent++;
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    await route.continue();
  });
  await openDraw(page, id);
  await submitTwice(page);
  const button = page.getByRole("button", { name: "Sorteando…" });
  await expect(button).toHaveAttribute("aria-busy", "true");
  await button.click({ force: true });
  await expect(heading(page)).toHaveText(GAME);
  expect(sent).toBe(1);
  expectFair(await pairsIn(id), EVERYONE);
});

test("[draw/failures-with-the-draw#opening-the-draw-fails]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await triedBefore(id);
  for (const [openIt, title] of [[openDraw, ASK], [openOwn, OWN]] as const) {
    await openIt(page, id);
    await without(reading, async () => {
      await page.reload();
      await expect(heading(page)).toHaveText("Algo salió mal");
    });
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(heading(page)).toHaveText(title);
  }
});

test("[draw/failures-with-the-draw#losing-access]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  const his = await browser.newContext();
  const phone = await his.newPage();
  await join(phone, juan.path);
  await replaceLink(id, "Juan");
  const [answer] = await Promise.all([phone.waitForResponse((r) => r.request().method() === "POST"), see(phone)]);
  await expect(heading(phone)).toHaveText(DEAD);
  expect(answer.headers()["x-action-redirect"] ?? "").not.toContain("Vale");
  await expect(phone.locator("body")).not.toContainText("Vale");
  const other = await gameOf(accountId, FOUR);
  await openDraw(page, other);
  await signOutElsewhere(accountId);
  await drawNow(page);
  await expectSignIn(page);
  expect(await pairsIn(other)).toEqual({});
  await his.close();
});

test("the buttons that draw with the list and that reveal show that they are working", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await triedBefore(id);
  await page.route("**/games/**", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await openOwn(page, id);
  await drawOwn(page);
  await expect(page.getByRole("button", { name: "Sorteando…" })).toHaveAttribute("aria-busy", "true");
  await expect(heading(page)).toHaveText(GAME);
  await see(page);
  await expect(page.getByRole("button", { name: "Abriendo…" })).toHaveAttribute("aria-busy", "true");
  await expect(recipient(page)).toBeVisible();
});
