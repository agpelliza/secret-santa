// Seeing who one gives to, after a new link too, and telling everyone about the draw.
import { expect, test } from "../support/test";
import { account, signedInDevice } from "../support/e2e";
import { gameOf, heading, open, options, row } from "../support/games";
import { anasGame, DEAD, join, linkOf, otherDevice, yes } from "../support/links";
import { CHOICE, deviceOf, newLinkFor, sent } from "../support/exclusions";
import { homeOf } from "../support/profiles";
import { alert, DONE, drawn, drawNow, expectHidden, GAME, hide, neutral, neverSays, openDraw, openGame, pairsIn, recipient, says, see, SEEN } from "../support/draw";
import { copied, given, noClipboard, shareMenu } from "../support/share";

const FOUR = { people: ["Juan", "Vale", "Pedro"] };
const RING = { Ana: "Juan", Juan: "Vale", Vale: "Pedro", Pedro: "Ana" };
const NEWS = "¡Ya está el sorteo de «Navidad en familia»! Abrí tu link de siempre para ver a quién le regalás.";
const OWN_NEWS = "¡Ya está el sorteo de «Navidad en familia»! Esta vez decidí yo a quiénes separar, sin tener en cuenta lo que eligió cada persona. Abrí tu link de siempre para ver a quién le regalás.";
const profile = "Ver su perfil";

test("[draw/reveal-who-you-give-to#reveal-it]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await drawn(id, RING);
  await join(page, juan.path);
  await says(page, DONE, "Cuidá que nadie más mire tu pantalla.");
  await neverSays(page, "Le regalás a");
  await see(page);
  await says(page, "Le regalás a");
  await expect(recipient(page)).toHaveText("Vale");
  await expect(recipient(page)).toBeFocused();
  await expect(page.getByRole("link", { name: profile })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ocultar" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ver a quién le regalás" })).toHaveCount(0);
});

test("[draw/reveal-who-you-give-to#the-organizer-reveals-theirs]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  await openGame(page, id);
  const [answer] = await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), see(page)]);
  await expect(recipient(page)).toHaveText("Juan");
  const text = await answer.text();
  expect(text).toContain("Juan");
  for (const other of ["Vale", "Pedro"]) expect(text).not.toContain(other);
});

test("[draw/reveal-who-you-give-to#open-their-profile]", async ({ page }) => {
  const { id, juan, vale } = await anasGame(await account(), FOUR);
  await drawn(id, RING);
  await join(page, juan.path);
  await see(page);
  await page.getByRole("link", { name: profile }).click({ timeout: 5000 });
  await expect(page).toHaveURL(new RegExp(`${homeOf(juan)}/people/${vale.member}$`));
  await expect(heading(page)).toHaveText("Vale");
  await page.goBack();
  await expect(heading(page)).toHaveText(GAME);
  await expectHidden(page);
  await see(page);
  await page.getByRole("link", { name: profile }).click();
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(heading(page)).toHaveText(GAME);
  await expectHidden(page);
});

test("[draw/reveal-who-you-give-to#hide-it]", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await drawn(id, RING);
  await join(page, juan.path);
  await see(page);
  await expect(recipient(page)).toHaveText("Vale");
  await hide(page);
  await expectHidden(page);
  await expect(page.getByRole("button", { name: "Ver a quién le regalás" })).toBeFocused();
  await see(page);
  await expect(recipient(page)).toHaveText("Vale");
  await page.reload();
  await expectHidden(page);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText(GAME);
  await expectHidden(page);
  await see(page);
  await expect(recipient(page)).toHaveText("Vale");
});

test("[draw/reveal-who-you-give-to#reveal-before-the-scripts-load]", async ({ browser }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await drawn(id, RING);
  const { page, context } = await otherDevice(browser, { javaScriptEnabled: false });
  await join(page, juan.path);
  await expectHidden(page);
  await see(page);
  await expect(recipient(page)).toHaveText("Vale");
  expect(page.url()).not.toContain((await linkOf(id, "Vale")).member);
  await hide(page);
  await expectHidden(page);
  await see(page);
  await expect(recipient(page)).toHaveText("Vale");
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText(GAME);
  await expectHidden(page);
  await context.close();
});

test("[draw/reveal-who-you-give-to#nothing-is-sent-before-the-tap]", async ({ browser }) => {
  const accountId = await account();
  const seen = [];
  for (const pairs of [RING, { Ana: "Vale", Vale: "Juan", Juan: "Pedro", Pedro: "Ana" }]) {
    const { id, juan } = await anasGame(accountId, FOUR);
    await drawn(id, pairs);
    const his = await deviceOf(browser, juan);
    seen.push({ sent: await neutral(await sent(his.page, his.home, GAME), id), shown: await his.page.locator("body").innerText() });
    await see(his.page);
    await expect(recipient(his.page)).toHaveText(pairs.Juan);
    await his.done();
  }
  expect(seen[1]).toEqual(seen[0]);
});

test("[draw/reveal-who-you-give-to#join-after-the-draw]", async ({ page }) => {
  const { id, vale } = await anasGame(await account(), FOUR);
  const before = await sent(page, vale.path, "¿Sos Vale?");
  await drawn(id, RING);
  // Whoever opens the link learns nothing about the draw before saying who they are.
  expect(await sent(page, vale.path, "¿Sos Vale?")).toBe(before);
  await neverSays(page, /sorte/i, /regal/i);
  await yes(page).click();
  await says(page, "¡Listo, ya estás en el juego!", DONE);
  await see(page);
  await expect(recipient(page)).toHaveText("Pedro");
});

test("[draw/reveal-who-you-give-to#the-organizer-s-new-name]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, FOUR);
  await drawn(id, { Juan: "Ana", Ana: "Vale", Vale: "Pedro", Pedro: "Juan" });
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await page.getByLabel("Tu nombre").fill("Anita");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(heading(page)).toHaveText(GAME);
  const his = await deviceOf(browser, juan);
  await see(his.page);
  await expect(recipient(his.page)).toHaveText("Anita");
  await his.done();
});

test("[games/the-game-s-page#after-the-draw]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await openDraw(page, id);
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  await open(page, "/games", "Mis juegos");
  await page.getByRole("link", { name: GAME }).click();
  await expect(heading(page)).toHaveText(GAME);
  await says(page, DONE, "Todavía no entró nadie.", "Falta mandarle el link");
  for (const name of ["Ver a quién le regalás", "Avisarles a todos"]) await expect(page.getByRole("button", { name })).toBeVisible();
  for (const name of ["Editar", "Tu perfil"]) await expect(page.getByRole("link", { name })).toBeVisible();
  for (const name of ["Sortear", "Agregar personas", "A quiénes separar", CHOICE]) await expect(page.getByRole("link", { name })).toHaveCount(0);
});

test("[personal-links/the-participant-s-page#the-game-was-drawn]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await deviceOf(browser, juan);
  await says(his.page, "Falta que se haga el sorteo.");
  await expect(his.page.getByRole("link", { name: CHOICE })).toBeVisible();
  await openDraw(page, id);
  await drawNow(page);
  await expect(heading(page)).toHaveText(GAME);
  await open(his.page, his.home, GAME);
  await says(his.page, DONE, "Ana", "Juan (vos)", "Vale");
  await neverSays(his.page, "Falta que se haga el sorteo", "Lo hace Ana");
  await expectHidden(his.page);
  await expect(his.page.getByRole("link", { name: "Tu perfil" })).toBeVisible();
  await expect(his.page.getByRole("link", { name: CHOICE })).toHaveCount(0);
  await his.done();
});

test("[draw/a-new-link-after-the-draw#a-lost-phone]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  const old = await deviceOf(browser, juan);
  await see(old.page);
  await expect(recipient(old.page)).toHaveText("Vale");
  await neverSays(old.page, "link anterior");
  const phone = await newLinkFor(page, browser, id, "Juan");
  await says(phone.page, SEEN);
  await see(phone.page);
  await expect(recipient(phone.page)).toHaveText("Vale");
  await says(phone.page, SEEN);
  await open(phone.page, phone.home, GAME);
  await says(phone.page, SEEN);
  await old.page.goto(old.home);
  await expect(heading(old.page)).toHaveText(DEAD);
  await Promise.all([old.done(), phone.done()]);
});

test("[draw/a-new-link-after-the-draw#somebody-looked-before-the-person-joined]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, vale } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  const stranger = await deviceOf(browser, vale);
  await see(stranger.page);
  await expect(recipient(stranger.page)).toHaveText("Pedro");
  const hers = await newLinkFor(page, browser, id, "Vale");
  await says(hers.page, SEEN);
  await Promise.all([stranger.done(), hers.done()]);
});

test("[draw/a-new-link-after-the-draw#not-seen-yet]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  const old = await deviceOf(browser, juan);
  await expectHidden(old.page);
  const phone = await newLinkFor(page, browser, id, "Juan");
  await neverSays(phone.page, /anterior/);
  await see(phone.page);
  await expect(recipient(phone.page)).toHaveText("Vale");
  await neverSays(phone.page, /anterior/);
  await open(phone.page, phone.home, GAME);
  await neverSays(phone.page, /anterior/);
  await Promise.all([old.done(), phone.done()]);
});

test("[draw/a-new-link-after-the-draw#a-second-new-link]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  const first = await deviceOf(browser, juan);
  await see(first.page);
  await expect(recipient(first.page)).toHaveText("Vale");
  const second = await newLinkFor(page, browser, id, "Juan");
  const third = await newLinkFor(page, browser, id, "Juan");
  await says(third.page, SEEN);
  await Promise.all([first.done(), second.done(), third.done()]);
});

test("[draw/a-new-link-after-the-draw#somebody-looked-with-a-link-in-between]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  const first = await deviceOf(browser, juan);
  await see(first.page);
  await expect(recipient(first.page)).toHaveText("Vale");
  const second = await newLinkFor(page, browser, id, "Juan");
  await see(second.page);
  await expect(recipient(second.page)).toHaveText("Vale");
  const third = await newLinkFor(page, browser, id, "Juan");
  await says(third.page, "Ya se vio a quién le regalás con 2 links anteriores tuyos. Si no los usaste todos vos, otra persona lo sabe.");
  await Promise.all([first.done(), second.done(), third.done()]);
});

test("[personal-links/a-new-link-replaces-the-old-one#a-new-link-once-the-game-is-drawn]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId, FOUR);
  const help = "Quien abra el nuevo va a ver a quién le regala Pedro. Si ya se vio con un link anterior, la página lo dice.";
  const said = async () => {
    await openGame(page, id);
    await options(page, "Pedro");
    const text = await page.getByRole("dialog").innerText();
    await expect(page.getByRole("button", { name: "Hacer un link nuevo" })).toHaveAccessibleDescription(/El link de antes deja de funcionar/);
    return text;
  };
  const his = await deviceOf(browser, await linkOf(id, "Pedro"));
  expect(await said()).not.toContain(help);
  await drawn(id, RING);
  const before = await said();
  expect(before).toContain(help);
  await open(his.page, his.home, GAME);
  await see(his.page);
  await expect(recipient(his.page)).toHaveText("Ana");
  expect(await said()).toBe(before);
  await his.done();
});

test("[draw/tell-everyone#send-the-news]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await drawn(id, RING);
  await shareMenu(page, "pick");
  await openGame(page, id);
  await page.getByRole("button", { name: "Avisarles a todos" }).click({ timeout: 5000 });
  await expect.poll(() => given(page)).toEqual([NEWS]);
  await expect(alert(page)).toHaveCount(0);
});

test("[draw/tell-everyone#send-the-news-after-deciding-alone]", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await drawn(id, RING, true);
  await shareMenu(page, null);
  await openGame(page, id);
  await page.getByRole("button", { name: "Avisarles a todos" }).click({ timeout: 5000 });
  await expect(page.locator("main").getByRole("status")).toHaveText("Copiamos el mensaje. Pegalo donde quieras mandarlo.");
  expect(await copied(page)).toBe(OWN_NEWS);
  const other = await context.newPage();
  await shareMenu(other, null);
  await noClipboard(other);
  await openGame(other, id);
  await other.getByRole("button", { name: "Avisarles a todos" }).click();
  await expect(other.getByLabel("Copiá este mensaje y mandalo:")).toHaveValue(OWN_NEWS);
});

test("[draw/tell-everyone#close-the-share-menu]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await drawn(id, RING);
  await shareMenu(page, "close");
  await openGame(page, id);
  const before = await page.locator("body").innerText();
  await page.getByRole("button", { name: "Avisarles a todos" }).click({ timeout: 5000 });
  await expect.poll(() => given(page)).toEqual([NEWS]);
  await page.waitForTimeout(300);
  expect(await page.locator("body").innerText()).toBe(before);
  await expect(page.getByRole("button", { name: "Avisarles a todos" })).toBeEnabled();
});

test("[draw/tell-everyone#someone-who-hasn-t-joined]", async ({ page, context, baseURL }) => {
  const { accountId } = await signedInDevice(context);
  const { id, vale } = await anasGame(accountId, FOUR);
  await drawn(id, RING);
  await shareMenu(page, "pick");
  await openGame(page, id);
  await page.getByRole("button", { name: "Mandar link a Vale" }).click({ timeout: 5000 });
  await expect(row(page, "Vale").getByRole("status")).toHaveText("Anotamos que le mandaste el link.");
  expect((await given(page))[0]).toContain(`${baseURL}${vale.path}`);
  await expect(row(page, "Vale")).toContainText("Todavía no entró");
  expect(await pairsIn(id)).toEqual(RING);
});

test("a page that the browser brings back as it was left hides the name", async ({ page }) => {
  const { id, juan } = await anasGame(await account(), FOUR);
  await drawn(id, RING);
  await join(page, juan.path);
  await see(page);
  await expect(recipient(page)).toHaveText("Vale");
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expectHidden(page);
});

test("a second tap while the share menu is open does nothing", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, FOUR);
  await drawn(id, RING);
  await shareMenu(page, "hold");
  await openGame(page, id);
  const button = page.getByRole("button", { name: "Avisarles a todos" });
  await button.click();
  await button.click();
  await page.waitForTimeout(300);
  expect(await given(page)).toEqual([NEWS]);
  // It would have been copied, or shown to be copied.
  await expect(page.locator("main")).not.toContainText(/Copiamos|Copiá este mensaje/);
  await page.evaluate(() => (window as unknown as { pickApp: () => void }).pickApp());
  // Once an app was picked, the button works again. This menu then fails, so the message is copied.
  await expect(async () => {
    await button.click();
    await expect(page.locator("main")).toContainText(/Copiamos|Copiá este mensaje/, { timeout: 500 });
  }).toPass({ timeout: 5000 });
});
