import { createHash } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import { expect, test } from "../support/test";
import { askForCode, db, freshEmail, moveTimeBack, SESSION_COOKIE, signedInDevice, typeCode } from "../support/e2e";

const DAY = 24 * 60 * 60;
const sessionCookie = async (context: BrowserContext) => (await context.cookies()).find((c) => c.name === SESSION_COOKIE);
const hashOf = (secret: string) => createHash("sha256").update(secret).digest();
const lastUsed = (secret: string, daysAgo: number) =>
  db()`update app.sessions set last_used_at = now() - make_interval(days => ${daysAgo}::int) where secret_hash = ${hashOf(secret)}::bytea`;
/** Makes the browser's copy of the cookie expire soon, as if it was last renewed long ago. */
async function cookieExpiringIn(context: BrowserContext, secret: string, seconds: number, baseURL: string) {
  await context.addCookies([{ name: SESSION_COOKIE, value: secret, domain: new URL(baseURL).hostname, path: "/",
    httpOnly: true, secure: true, sameSite: "Lax", expires: Math.floor(Date.now() / 1000) + seconds }]);
}

test("[accounts/remember-the-device#reopen-the-app]", async ({ page, context, browser, baseURL }) => {
  const email = freshEmail("reopen-app");
  await typeCode(page, await askForCode(page, email));
  await expect(page).toHaveURL(/\/games$/);
  // The cookie outlives the browser: it is kept for 400 days, not for the session.
  const cookie = await sessionCookie(context);
  expect(Math.abs(cookie!.expires - (Date.now() / 1000 + 400 * DAY))).toBeLessThan(60);

  const reopened = await browser.newContext({ storageState: await context.storageState(), baseURL });
  const again = await reopened.newPage();
  await again.goto("/");
  await expect(again).toHaveURL(/\/games$/);
  await expect(again.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
  await reopened.close();
});

test("[accounts/remember-the-device#reopen-the-app] each visit renews the cookie", async ({ page, context, baseURL }) => {
  const { secret } = await signedInDevice(context, undefined, baseURL);
  await cookieExpiringIn(context, secret, 3 * DAY, baseURL!);
  await page.goto("/games");
  expect((await sessionCookie(context))!.expires).toBeGreaterThan(Date.now() / 1000 + 399 * DAY);
});

test("[accounts/remember-the-device#two-devices]", async ({ page, browser, baseURL }) => {
  const email = freshEmail("two-devices");
  await typeCode(page, await askForCode(page, email));
  await expect(page).toHaveURL(/\/games$/);
  await moveTimeBack(email, 61);

  const second = await browser.newContext({ baseURL, extraHTTPHeaders: { "X-Real-IP": "10.252.0.2" } });
  const other = await second.newPage();
  await other.waitForTimeout(1100);
  await typeCode(other, await askForCode(other, email));
  await expect(other).toHaveURL(/\/games$/);

  await page.goto("/games");
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
  await second.close();
});

test("[accounts/remember-the-device#back-after-months]", async ({ page, context, baseURL }) => {
  const { secret } = await signedInDevice(context, undefined, baseURL);
  await lastUsed(secret, 300);
  await cookieExpiringIn(context, secret, 100 * DAY, baseURL!);
  await page.goto("/games");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
  const [row] = await db()`select extract(epoch from now() - last_used_at)::int as seconds from app.sessions where secret_hash = ${hashOf(secret)}::bytea`;
  expect(row?.seconds).toBeLessThan(60);
  expect((await sessionCookie(context))!.expires).toBeGreaterThan(Date.now() / 1000 + 399 * DAY);
});

test("[accounts/remember-the-device#unused-for-over-400-days]", async ({ page, context, baseURL }) => {
  const { secret } = await signedInDevice(context, undefined, baseURL);
  await lastUsed(secret, 401);
  await page.goto("/games");
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  expect(await sessionCookie(context)).toBeUndefined();
  expect(await db()`select 1 from app.sessions where secret_hash = ${hashOf(secret)}::bytea`).toHaveLength(0);
});

for (const path of ["/games", "/account"]) {
  test(`[accounts/remember-the-device#signed-out-device-opens-my-games] ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in$/);
  });
}

test("[accounts/remember-the-device#signed-in-device-opens-sign-in]", async ({ page, context, baseURL }) => {
  await signedInDevice(context, undefined, baseURL);
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/games$/);
});
