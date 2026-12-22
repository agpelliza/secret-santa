import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { gameOf, heading, open, people, row } from "../support/games";
import { anasGame, join, linkOf, OOPS, otherDevice, replaceLink, without, yes } from "../support/links";

const send = (page: Page, name: string) => page.getByRole("button", { name: `Mandar link a ${name}` });
const progress = (page: Page) => page.locator("main .facts p").filter({ hasText: /entr(ó|aron)/ });

type Share = "pick" | "close" | "fail" | "hold";
/** A share menu that picks an app, is closed, fails or stays open; or none. It keeps what it was given. */
async function shareMenu(page: Page, answer: Share | null) {
  await page.addInitScript((how) => {
    const given: string[] = [];
    const share = (data: { text: string }) => {
      if (how === "hold" && given.length) return Promise.reject(new DOMException("already sharing", "InvalidStateError"));
      given.push(data.text);
      if (how === "close") return Promise.reject(new DOMException("closed", "AbortError"));
      if (how === "fail") return Promise.reject(new DOMException("not allowed", "NotAllowedError"));
      return how === "pick" ? Promise.resolve() : new Promise<void>((resolve) => Object.assign(window, { pickApp: resolve }));
    };
    Object.assign(window, { given });
    Object.defineProperty(navigator, "share", { value: how ? share : undefined, configurable: true });
  }, answer);
}
const given = (page: Page) => page.evaluate(() => (window as unknown as { given: string[] }).given);
const noClipboard = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
const copied = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const message = (name: string, link: string) => `Hola, ${name}. Ana te invitó a jugar al amigo invisible en «Navidad en familia». Este link es solo para vos, no lo reenvíes: ${link}`;

test("[games/the-game-s-page#where-each-link-stands]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId, { people: ["Juan", "Vale", "Pedro"] });
  const pedro = await linkOf(id, "Pedro");
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  await db()`update app.links set sent = true where id = ${(await linkOf(id, "Vale")).id}::uuid`;
  await db()`update app.links set device_hash = '\\x01' where id = ${pedro.id}::uuid`;
  const sent = await (await page.goto(`/games/${id}`))!.text();
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  await expect(row(page, "Vale")).toContainText("Todavía no entró");
  await expect(row(page, "Pedro")).toContainText("Ya entró");
  await expect(send(page, "Juan")).toBeVisible();
  await expect(send(page, "Vale")).toBeVisible();
  await expect(send(page, "Pedro")).toHaveCount(0);
  await expect(progress(page)).toHaveText("Ya entró 1 de 3 personas.");
  // A used link isn't sent to the organizer's browser.
  expect(sent).toContain((await linkOf(id, "Vale")).path.slice("/join/".length));
  expect(sent).not.toContain(pedro.path.slice("/join/".length));
});

test("[games/the-game-s-page#nobody-or-everybody-has-joined]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(progress(page)).toHaveText("Todavía no entró nadie.");
  await db()`update app.links set device_hash = '\\x01' where member_id in (select id from app.members where game_id = ${id}::uuid)`;
  await page.reload();
  await expect(progress(page)).toHaveText("Ya entraron todas las personas.");
});

test("[games/the-game-s-page#only-the-organizer]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(progress(page)).toHaveText("Todavía no entró nadie.");
  await db()`delete from app.members where game_id = ${id}::uuid and not organizer`;
  await page.reload();
  await expect(people(page)).toHaveCount(1);
  await expect(progress(page)).toHaveCount(0);
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("[participants/send-each-person-their-link#share-from-a-phone]", async ({ page, context, browser, baseURL }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await shareMenu(page, "pick");
  await open(page, `/games/${id}`, "Navidad en familia");
  await send(page, "Juan").click({ timeout: 5000 });
  await expect(row(page, "Juan")).toContainText("Todavía no entró");
  await expect(row(page, "Juan").getByRole("status")).toHaveText("Anotamos que le mandaste el link.");
  await expect(row(page, "Vale")).toContainText("Falta mandarle el link");
  await expect(send(page, "Juan")).toBeFocused();
  const [text] = await given(page);
  expect(text).toBe(message("Juan", `${baseURL}${juan.path}`));
  const his = await otherDevice(browser);
  await join(his.page, text!.slice(text!.indexOf("http")));
  await his.context.close();
});

for (const how of ["no share menu", "a share menu that fails"] as const) {
  test(`[participants/send-each-person-their-link#copy-where-there-is-no-share-menu] ${how}`, async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const { accountId } = await signedInDevice(context);
    const { id, juan } = await anasGame(accountId);
    await shareMenu(page, how === "no share menu" ? null : "fail");
    await open(page, `/games/${id}`, "Navidad en familia");
    await send(page, "Juan").click({ timeout: 5000 });
    await expect(row(page, "Juan")).toContainText("Todavía no entró");
    await expect(row(page, "Juan").getByRole("status")).toHaveText("Copiamos el mensaje para Juan. Pegalo donde quieras mandárselo.");
    expect(await copied(page)).toBe(message("Juan", `${baseURL}${juan.path}`));
  });
}

test("[participants/send-each-person-their-link#can-t-share-or-copy]", async ({ page, context, baseURL }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await shareMenu(page, null);
  await noClipboard(page);
  await open(page, `/games/${id}`, "Navidad en familia");
  await send(page, "Juan").click({ timeout: 5000 });
  await expect(row(page, "Juan")).toContainText("Todavía no entró");
  const field = page.getByLabel("Copiá este mensaje y mandáselo a Juan:");
  await expect(field).toHaveValue(message("Juan", `${baseURL}${juan.path}`));
  await field.focus();
  expect(await field.evaluate((area) => { const { selectionStart, selectionEnd, value } = area as HTMLTextAreaElement; return selectionEnd - selectionStart === value.length; })).toBe(true);
});

test("[participants/send-each-person-their-link#close-the-share-menu]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, "close");
  await open(page, `/games/${id}`, "Navidad en familia");
  await send(page, "Juan").click({ timeout: 5000 });
  await expect.poll(async () => (await given(page)).length).toBe(1);
  await page.waitForTimeout(500);
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveCount(0);
  expect((await linkOf(id, "Juan")).sent).toBe(false);
  // And the button works again.
  await send(page, "Juan").click();
  await expect.poll(async () => (await given(page)).length).toBe(2);
});

test("[participants/send-each-person-their-link#send-it-again]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, "pick");
  const texts: string[] = [];
  for (let time = 0; time < 2; time++) {
    await open(page, `/games/${id}`, "Navidad en familia");
    await send(page, "Juan").click({ timeout: 5000 });
    await expect(row(page, "Juan").getByRole("status")).toHaveText("Anotamos que le mandaste el link.");
    texts.push(...(await given(page)));
  }
  expect(texts).toHaveLength(2);
  expect(texts[0]).toBe(texts[1]);
  const his = await otherDevice(browser);
  await join(his.page, texts[0]!.slice(texts[0]!.indexOf("http")));
  await his.context.close();
});

test("[participants/send-each-person-their-link#tap-send-twice]", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, "hold");
  await open(page, `/games/${id}`, "Navidad en familia");
  await page.evaluate(() => navigator.clipboard.writeText("lo de antes"));
  await send(page, "Juan").click({ timeout: 5000 });
  await send(page, "Juan").click({ force: true });
  await send(page, "Vale").click({ force: true });
  await page.waitForTimeout(500);
  expect(await given(page)).toHaveLength(1);
  expect(await copied(page)).toBe("lo de antes");
  expect((await linkOf(id, "Juan")).sent).toBe(false);
  await page.evaluate(() => (window as unknown as { pickApp: () => void }).pickApp());
  await expect(row(page, "Juan")).toContainText("Todavía no entró");
  expect(await linkOf(id, "Juan")).toMatchObject({ sent: true });
  expect(await linkOf(id, "Vale")).toMatchObject({ sent: false });
});

test("[participants/send-each-person-their-link#send-a-link-that-was-replaced]", async ({ page, context, baseURL }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, "pick");
  await open(page, `/games/${id}`, "Navidad en familia");
  const newer = await replaceLink(id, "Juan");
  await send(page, "Juan").click({ timeout: 5000 });
  await expect(row(page, "Juan").getByRole("alert")).toHaveText("El link que mandaste ya no funciona, porque hay uno más nuevo. Mandáselo de nuevo.");
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  expect((await linkOf(id, "Juan")).sent).toBe(false);
  await send(page, "Juan").click();
  await expect(row(page, "Juan").getByRole("status")).toHaveText("Anotamos que le mandaste el link.");
  expect((await given(page))[1]).toBe(message("Juan", `${baseURL}${newer.path}`));
});

test("[participants/send-each-person-their-link#send-a-replaced-link-when-the-newer-one-was-used]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, "pick");
  await open(page, `/games/${id}`, "Navidad en familia");
  const newer = await replaceLink(id, "Juan");
  const his = await otherDevice(browser);
  await join(his.page, newer.path);
  await send(page, "Juan").click({ timeout: 5000 });
  await expect(row(page, "Juan")).toContainText("Ya entró");
  await expect(row(page, "Juan").getByRole("status")).toHaveText("El link que mandaste no funciona, pero Juan ya entró con uno más nuevo.");
  await expect(send(page, "Juan")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Opciones de Juan" })).toBeFocused();
  await his.context.close();
});

test("[participants/send-each-person-their-link#send-a-link-to-someone-removed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, "pick");
  await open(page, `/games/${id}`, "Navidad en familia");
  await db()`delete from app.members where game_id = ${id}::uuid and name = 'Juan'`;
  await send(page, "Juan").click({ timeout: 5000 });
  await expect(page.getByText("Juan ya no está en el juego. El link que mandaste no funciona.")).toBeVisible();
  await expect(people(page).locator("b")).toHaveText(["Ana (vos)", "Vale"]);
});

test("[participants/send-each-person-their-link#send-a-link-to-someone-who-just-joined]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await shareMenu(page, "pick");
  await open(page, `/games/${id}`, "Navidad en familia");
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await send(page, "Juan").click({ timeout: 5000 });
  await expect(row(page, "Juan")).toContainText("Ya entró");
  await expect(send(page, "Juan")).toHaveCount(0);
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
  // Once Juan is in, that his link was sent is no news.
  await expect(row(page, "Juan").getByRole("status")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Opciones de Juan" })).toBeFocused();
  await his.page.reload();
  await expect(heading(his.page)).toHaveText("Navidad en familia");
  await his.context.close();
});

const linksUpdate = { take: "revoke update on app.links from app", back: "grant update (sent) on app.links to app" };

test("[participants/send-each-person-their-link#saving-that-it-was-sent-fails]", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, null);
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(send(page, "Juan")).toBeVisible();
  await without(linksUpdate, async () => {
    await send(page, "Juan").click();
    await expect(row(page, "Juan").getByRole("alert")).toHaveText(OOPS);
  });
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  const text = await copied(page);
  const his = await otherDevice(browser);
  await join(his.page, text.slice(text.indexOf("http")));
  await his.context.close();
});

test("[participants/send-each-person-their-link#the-connection-drops-after-sending]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await shareMenu(page, null);
  await noClipboard(page);
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(send(page, "Juan")).toBeVisible();
  await page.route("**/games/**", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await send(page, "Juan").click();
  await expect(row(page, "Juan").getByRole("alert")).toHaveText(OOPS);
  await expect(page.getByLabel("Copiá este mensaje y mandáselo a Juan:")).toHaveValue(/^Hola, Juan\./);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(row(page, "Vale")).toBeVisible();
  // Once the connection is back, sending again works.
  await page.unroute("**/games/**");
  await send(page, "Juan").click();
  await expect(row(page, "Juan")).toContainText("Todavía no entró");
});

test("people added later get a link too", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await open(page, `/games/${id}/people/new`, "Agregar personas");
  await page.getByLabel("Nombres").fill("Juan, Vale");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(people(page)).toHaveCount(3);
  await expect(row(page, "Vale")).toContainText("Falta mandarle el link");
  const hers = await otherDevice(browser);
  await hers.page.goto((await linkOf(id, "Vale")).path);
  await expect(heading(hers.page)).toHaveText("¿Sos Vale?");
  await expect(yes(hers.page)).toBeVisible();
  await hers.context.close();
});
