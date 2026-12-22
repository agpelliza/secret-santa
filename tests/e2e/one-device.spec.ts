import type { BrowserContext } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, db, signedInDevice } from "../support/e2e";
import { heading } from "../support/games";
import { anasGame, DEAD, DEVICE_COOKIE, join, linkOf, otherDevice, replaceLink, USED, yes } from "../support/links";

const DAY = 24 * 60 * 60;
const deviceCookie = async (context: BrowserContext) => (await context.cookies()).find((cookie) => cookie.name === DEVICE_COOKIE);

test("[personal-links/one-device-per-link#reopen-on-the-same-device]", async ({ page, context, browser }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  const reopened = await otherDevice(browser, { storageState: await context.storageState() });
  await reopened.page.goto(juan.path);
  await expect(heading(reopened.page)).toHaveText("Navidad en familia");
  await expect(reopened.page.getByRole("status")).toHaveCount(0);
  await reopened.context.close();
});

test("[personal-links/one-device-per-link#back-after-months]", async ({ page, context }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  const his = new URL(page.url()).pathname;
  for (const path of [juan.path, his]) {
    // 399 days after the last visit, the browser is about to forget.
    const cookie = (await deviceCookie(context))!;
    await context.addCookies([{ ...cookie, expires: Math.floor(Date.now() / 1000) + DAY }]);
    await page.goto(path);
    await expect(heading(page)).toHaveText("Navidad en familia");
    const renewed = (await deviceCookie(context))!;
    expect(renewed.value).toBe(cookie.value);
    expect(Math.abs(renewed.expires - (Date.now() / 1000 + 400 * DAY)), path).toBeLessThan(60);
    expect(renewed).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax", path: "/" });
  }
});

test("[personal-links/one-device-per-link#open-on-a-second-device]", async ({ page, browser }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  const computer = await otherDevice(browser);
  const sent = await (await computer.page.goto(juan.path))!.text();
  await expect(heading(computer.page)).toHaveText(USED);
  await expect(computer.page.getByText("Cada link funciona en un solo dispositivo, para cuidar el secreto. Si querés entrar desde este, o si no fuiste vos, pedile a Ana un link nuevo.")).toBeVisible();
  for (const secret of ["Juan", "Navidad", "Vale"]) expect(sent, secret).not.toContain(secret);
  await computer.context.close();
});

test("[personal-links/one-device-per-link#two-devices-confirm-at-the-same-time]", async ({ browser }) => {
  const { juan } = await anasGame(await account());
  const both = [await otherDevice(browser), await otherDevice(browser)];
  for (const { page } of both) {
    await page.goto(juan.path);
    await expect(heading(page)).toHaveText("¿Sos Juan?");
  }
  await Promise.all(both.map(({ page }) => yes(page).click()));
  for (const { page } of both) await expect(heading(page)).toHaveText(/^(Navidad en familia|Este link ya se usó en otro dispositivo)$/);
  for (const { page } of both) await expect(heading(page)).toBeFocused();
  const titles = await Promise.all(both.map(({ page }) => heading(page).innerText()));
  expect(titles.sort()).toEqual([USED, "Navidad en familia"]);
  await Promise.all(both.map(({ context }) => context.close()));
});

test("[personal-links/one-device-per-link#two-people-share-a-device]", async ({ page }) => {
  const { juan, vale } = await anasGame(await account());
  await join(page, juan.path);
  await join(page, vale.path);
  for (const [path, you] of [[juan.path, "Juan (vos)"], [vale.path, "Vale (vos)"]] as const) {
    await page.goto(path);
    await expect(heading(page)).toHaveText("Navidad en familia");
    await expect(page.getByText("(vos)")).toHaveText(you);
  }
});

test("[personal-links/one-device-per-link#signing-out-of-an-account]", async ({ page, context }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await signedInDevice(context);
  await page.goto("/account");
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(page).not.toHaveURL(/account/);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("Navidad en familia");
});

test("[personal-links/links-that-don-t-work#another-person-s-page]", async ({ page, browser }) => {
  const { juan, vale } = await anasGame(await account());
  await join(page, juan.path);
  const juans = new URL(page.url()).pathname;
  const hers = await otherDevice(browser);
  await join(hers.page, vale.path);
  const answer = await hers.page.goto(juans);
  expect(answer!.status()).toBe(404);
  await expect(heading(hers.page)).toHaveText(DEAD);
  expect(await answer!.text()).not.toContain("Juan");
  // Nor does a page open for a device with no link at all, or for the organizer's own row.
  const stranger = await otherDevice(browser);
  for (const path of [juans, "/play/hola", `/play/${juan.id}`]) {
    await stranger.page.goto(path);
    await expect(heading(stranger.page), path).toHaveText(DEAD);
  }
  await Promise.all([hers.context.close(), stranger.context.close()]);
});

test("[personal-links/links-stay-private#what-the-server-answers]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  const answers = [await page.goto(juan.path)];
  await join(page, juan.path);
  answers.push(await page.goto(new URL(page.url()).pathname), await page.goto("/join/hola"));
  for (const answer of answers) {
    const headers = answer!.headers();
    expect(headers["cache-control"]).toBe("private, no-store");
    expect(headers["x-robots-tag"]).toBe("noindex");
    expect(headers["referrer-policy"]).toBe("same-origin");
  }
  // What another site is told when someone goes there from these pages.
  await page.route("https://example.com/**", (route) => route.fulfill({ body: JSON.stringify(route.request().headers()), contentType: "text/html" }));
  await page.goto(juan.path);
  await Promise.all([page.waitForURL("https://example.com/"), page.evaluate(() => { location.href = "https://example.com/"; })]);
  expect(await page.locator("body").innerText()).not.toMatch(/referer|localhost/i);
});

test("a replaced link's device loses its page at once", async ({ page }) => {
  const { id, juan } = await anasGame(await account());
  await join(page, juan.path);
  const replaced = await replaceLink(id, "Juan");
  await page.reload();
  await expect(heading(page)).toHaveText(DEAD);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText(DEAD);
  await join(page, replaced.path);
  expect((await linkOf(id, "Juan")).used).toBe(true);
  expect(await db()`select 1 from app.links where id = ${juan.id}::uuid`).toHaveLength(0);
});
