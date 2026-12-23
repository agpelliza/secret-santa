// The daily cleanup, called at its address, and what people see afterwards (data-retention,
// tasks 4.1, 4.3 and 4.4).
import { expect, test } from "../support/test";
import { account, askForCode, db, freshEmail, moveTimeBack, signedInDevice, typeCode } from "../support/e2e";
import { gameOf, heading, inDays, open, storedGames, today } from "../support/games";
import { drawn } from "../support/draw";
import { anasGame, DEAD, join, otherDevice } from "../support/links";
import { callDaily, dueOn, idsOf, tablesWith, unusedFor } from "../support/retention";

const EMPTY = "Todavía no tenés juegos.";
const lastUsed = async (id: string) => (await db()`select to_char(last_used_on, 'YYYY-MM-DD') as date from app.accounts where id = ${id}::uuid`)[0]!.date as string;

test("[data-retention/the-daily-cleanup#called-without-the-secret]", async ({ request }) => {
  const secret = process.env.CRON_SECRET ?? "";
  expect(secret.length).toBeGreaterThanOrEqual(32);
  const ana = await account();
  await dueOn(db(), await gameOf(ana), today());
  for (const authorization of [null, "", "Bearer", `Bearer ${secret}x`, `Bearer ${secret.slice(0, -1)}`, `Bearer x${secret.slice(1)}`, secret, `Basic ${secret}`, `Bearer ${secret} ${secret}`]) {
    const answer = await callDaily(request, authorization);
    expect([answer.status(), await answer.text()], String(authorization)).toEqual([401, ""]);
  }
  expect((await callDaily(request, null, `/api/daily?secret=${secret}`)).status()).toBe(401);
  expect(await storedGames(ana)).toHaveLength(1);
  // The right one does it.
  const answer = await callDaily(request);
  expect([answer.status(), await answer.text(), answer.headers()["cache-control"]]).toEqual([200, "", "no-store"]);
  expect(await storedGames(ana)).toHaveLength(0);
});

test("[data-retention/the-daily-cleanup#run-twice]", async ({ request }) => {
  const [ana, unused] = [await account(), await account()];
  for (let i = 0; i < 5; i++) await dueOn(db(), (await anasGame(ana)).id, today());
  const kept = await gameOf(ana);
  await unusedFor(db(), unused, 367);
  const answers = await Promise.all([callDaily(request), callDaily(request)]);
  expect(answers.map((answer) => answer.status())).toEqual([200, 200]);
  expect((await storedGames(ana)).map((game) => game.id)).toEqual([kept]);
  expect(await db()`select 1 from app.accounts where id = ${unused}::uuid`).toHaveLength(0);
});

test("[data-retention/delete-a-game-when-its-time-ends#the-day-comes]", async ({ page, context, browser, request }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await drawn(id, { Ana: "Juan", Juan: "Vale", Vale: "Ana" });
  const juans = await otherDevice(browser);
  await join(juans.page, juan.path);
  const ids = await idsOf(db(), id);

  await dueOn(db(), id, inDays(1));
  expect((await callDaily(request)).status()).toBe(200);
  await open(page, `/games/${id}`, "Navidad en familia");
  await juans.page.reload();
  await expect(heading(juans.page)).toHaveText("Navidad en familia");

  // The day after.
  await dueOn(db(), id, today());
  expect((await callDaily(request)).status()).toBe(200);
  await open(page, "/games", "Mis juegos");
  await expect(page.getByText(EMPTY)).toBeVisible();
  await page.goto(`/games/${id}`);
  await expect(heading(page)).toHaveText("No encontramos esta página");
  await juans.page.goto(juan.path);
  await expect(heading(juans.page)).toHaveText(DEAD);
  expect(await tablesWith(db(), ids)).toEqual([]);
  await juans.context.close();
});

test("[data-retention/delete-unused-accounts#a-year-without-use] [data-retention/delete-unused-accounts#come-back-later]", async ({ page, request }) => {
  const email = freshEmail("unused");
  await typeCode(page, await askForCode(page, email));
  await expect(heading(page)).toHaveText("Mis juegos");
  const [{ id } = {}] = await db()`select id from app.accounts where email = ${email}`;
  await unusedFor(db(), id, 367);
  // The code was a year ago too.
  await moveTimeBack(email, 25 * 3600);
  expect((await callDaily(request)).status()).toBe(200);
  expect(await tablesWith(db(), [email, id])).toEqual([]);
  expect(await db()`select 1 from auth.users where email = ${email}`).toHaveLength(0);
  await page.goto("/games");
  await expect(page).toHaveURL(/\/sign-in$/);

  await typeCode(page, await askForCode(page, email));
  await expect(heading(page)).toHaveText("Mis juegos");
  await expect(page.getByText(EMPTY)).toBeVisible();
  const [again] = await db()`select id from app.accounts where email = ${email}`;
  expect(again!.id).not.toBe(id);
});

test("[data-retention/delete-unused-accounts#only-a-participant-s-page]", async ({ page, context, request }) => {
  const { accountId } = await signedInDevice(context);
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  const juansPage = page.url().split("?")[0]!;
  await unusedFor(db(), accountId, 367);
  await open(page, juansPage, "Navidad en familia");
  expect(await lastUsed(accountId)).toBe(inDays(-367));
  expect((await callDaily(request)).status()).toBe(200);
  expect(await db()`select 1 from app.accounts where id = ${accountId}::uuid`).toHaveLength(0);
  await open(page, juansPage, "Navidad en familia");
  await page.goto("/games");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("My games, My account, a game's pages and anybody's link count as using an account", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { juan } = await anasGame(await account());
  const mine = await gameOf(accountId);
  for (const path of ["/games", "/account", `/games/${mine}`, `/games/${mine}/delete`, juan.path]) {
    await unusedFor(db(), accountId, 300);
    await page.goto(path);
    expect(await lastUsed(accountId), path).toBe(today());
  }
  // Also a link that this device already holds, which leads straight to Juan's page.
  await join(page, juan.path);
  await unusedFor(db(), accountId, 300);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("Navidad en familia");
  expect(await lastUsed(accountId)).toBe(today());
});

test("[data-retention/delete-unused-accounts#what-my-account-says]", async ({ page, context }) => {
  await signedInDevice(context);
  await open(page, "/account", "Mi cuenta");
  await expect(page.getByText("Si no organizás ningún juego y no entrás a tu cuenta durante un año, la borramos con tu email.", { exact: true })).toBeVisible();
});
