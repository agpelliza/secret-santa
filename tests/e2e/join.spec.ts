import { devices } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, db, dropCookie, SESSION_COOKIE, signedInDevice } from "../support/e2e";
import { heading, inDays, inWords } from "../support/games";
import { anasGame, DEAD, INSTAGRAM, join, linkOf, otherDevice, replaceLink, yes } from "../support/links";

const LOST = "Puede que esté incompleto o que haya uno más nuevo. Fijate en tus mensajes, o pedile uno a quien organiza el juego.";

test("[personal-links/confirm-who-you-are#yes-it-s-me]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await yes(page).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(page.getByRole("status")).toHaveText("¡Listo, ya estás en el juego!");
  expect(page.url()).not.toContain(juan.path.slice("/join/".length));
  // Nor is the link one step back in the browser's history.
  await page.goBack();
  expect(page.url()).not.toContain(juan.path);
});

test("[personal-links/confirm-who-you-are#what-an-unused-link-shows]", async ({ page }) => {
  const { juan } = await anasGame(await account(), { min: 12_345 });
  const sent = await (await page.goto(juan.path))!.text();
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await expect(page.getByText("Ana te invitó a jugar al amigo invisible en «Navidad en familia».")).toBeVisible();
  await expect(page.getByText("Tu link va a funcionar solo en este dispositivo. Entrá desde el que usás siempre.")).toBeVisible();
  expect(sent).toContain("Juan");
  // The page carries the app's fixed texts, so this looks for the game's own values.
  for (const secret of ["Vale", inDays(30), inWords(inDays(30)), "12.345", "12345"]) expect(sent, secret).not.toContain(secret);
});

test("[personal-links/confirm-who-you-are#a-message-app-opens-the-link-for-a-preview]", async ({ page, playwright, baseURL }) => {
  const { id, juan } = await anasGame(await account());
  const server = await playwright.request.newContext({ baseURL, userAgent: "WhatsApp/2.23.20.0" });
  for (let time = 0; time < 3; time++) {
    const html = await (await server.get(juan.path)).text();
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head).toContain("<title>Amigo invisible</title>");
    expect(head).toMatch(/<meta name="description" content="[^"]+"/);
    for (const name of ["Juan", "Ana", "Navidad"]) expect(head, name).not.toContain(name);
  }
  await server.dispose();
  expect(await linkOf(id, "Juan")).toMatchObject({ sent: false, used: false });
  await join(page, juan.path);
});

test("[personal-links/confirm-who-you-are#this-isn-t-me]", async ({ page }) => {
  const { id, juan } = await anasGame(await account());
  await page.goto(juan.path);
  await page.getByRole("link", { name: "No soy yo" }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText("Este link es de Juan");
  await expect(page.getByText("Pedile el tuyo a Ana.")).toBeVisible();
  // What was tapped is gone, so focus starts again from the new screen's heading.
  await expect(heading(page)).toBeFocused();
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await expect(heading(page)).toBeFocused();
  expect((await linkOf(id, "Juan")).used).toBe(false);
  await join(page, juan.path);
});

test("[personal-links/confirm-who-you-are#confirm-before-the-scripts-load]", async ({ browser }) => {
  const { juan } = await anasGame(await account());
  const { context, page } = await otherDevice(browser, { javaScriptEnabled: false });
  await join(page, juan.path);
  await expect(page.getByText("¡Listo, ya estás en el juego!")).toBeVisible();
  await context.close();
});

test("a sign-in form sent before the scripts load gets its answer", async ({ browser }) => {
  const { context, page } = await otherDevice(browser, { javaScriptEnabled: false });
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("ana@ejemplo");
  await page.getByRole("button", { name: "Mandame el código" }).click();
  await expect(page.getByText("Escribí un email completo, como ana@ejemplo.com.")).toBeVisible();
  await context.close();
});

test("[personal-links/confirm-who-you-are#the-organizer-opens-a-person-s-link]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("Este link es para Juan");
  await expect(page.getByText("Si lo usás vos, no le va a servir.")).toBeVisible();
  await expect(yes(page)).toHaveCount(0);
  await page.getByRole("link", { name: "Volver al juego" }).click();
  await expect(page).toHaveURL(new RegExp(`/games/${id}$`));
  expect((await linkOf(id, "Juan")).used).toBe(false);
});

test("[personal-links/confirm-who-you-are#the-organizer-opens-a-used-link]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("Este link es para Juan");
  await expect(page.getByText("Ya se usó para entrar. Si no fue Juan, hacele un link nuevo desde el juego.")).toBeVisible();
  await page.getByRole("link", { name: "Volver al juego" }).click();
  await expect(page).toHaveURL(new RegExp(`/games/${id}$`));
  await his.context.close();
});

test("[personal-links/confirm-who-you-are#the-organizer-sends-the-confirmation-directly]", async ({ page, context }) => {
  const { accountId, email } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  // The page is opened signed out, so it has the button; the request is sent signed in.
  await dropCookie(context, SESSION_COOKIE);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await signedInDevice(context, email);
  await yes(page).click();
  await expect(heading(page)).toHaveText("Este link es para Juan");
  expect((await linkOf(id, "Juan")).used).toBe(false);
});

test("[personal-links/links-that-don-t-work#replaced-removed-or-made-up] cut or made up", async ({ page }) => {
  const { juan } = await anasGame(await account());
  // It works whole, so what follows is about the link and not about the page.
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  const last = juan.path.at(-1) === "A" ? "Q" : "A";
  for (const path of [juan.path.slice(0, -1), juan.path.slice(0, -1) + last, `${juan.path}x`, "/join/hola", "/join/%00", `/join/${"a".repeat(5000)}`]) {
    const answer = await page.goto(path);
    expect(answer!.status(), path).toBe(404);
    await expect(heading(page)).toHaveText(DEAD);
    await expect(page.getByText(LOST)).toBeVisible();
  }
});

test.describe("links opened inside another app", () => {
  const advice = "Abriste el link adentro de otra app. Para que el juego te quede guardado, abrilo en Chrome o Safari.";

  test("[personal-links/links-opened-inside-another-app#opened-inside-instagram]", async ({ browser, baseURL }) => {
    const { juan } = await anasGame(await account());
    const { context, page } = await otherDevice(browser, { userAgent: INSTAGRAM, permissions: ["clipboard-read", "clipboard-write"] });
    await page.goto(juan.path);
    await expect(page.getByText(advice)).toBeVisible();
    await page.getByRole("button", { name: "Copiar link" }).click();
    await expect(page.getByRole("status")).toHaveText("Copiamos el link. Pegalo en Chrome o Safari.");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}${juan.path}`);
    await yes(page).click();
    await expect(heading(page)).toHaveText("Navidad en familia");
    await context.close();
  });

  test("[personal-links/links-opened-inside-another-app#the-link-can-t-be-copied]", async ({ browser, baseURL }) => {
    const { juan } = await anasGame(await account());
    const { context, page } = await otherDevice(browser, { userAgent: INSTAGRAM });
    await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
    await page.goto(juan.path);
    await expect(page.getByText(advice)).toBeVisible();
    await page.getByRole("button", { name: "Copiar link" }).click();
    const link = page.getByLabel("Copiá este link y abrilo en Chrome o Safari:");
    await expect(link).toHaveValue(`${baseURL}${juan.path}`);
    await link.focus();
    expect(await link.evaluate((field) => (field as HTMLTextAreaElement).selectionEnd)).toBe(`${baseURL}${juan.path}`.length);
    await context.close();
  });

  test("[personal-links/links-opened-inside-another-app#opened-in-a-phone-s-browser]", async ({ browser }) => {
    const { juan } = await anasGame(await account());
    for (const phone of ["Pixel 7", "iPhone 15"]) {
      const { context, page } = await otherDevice(browser, { userAgent: devices[phone]!.userAgent });
      await page.goto(juan.path);
      await expect(heading(page)).toHaveText("¿Sos Juan?");
      await expect(page.getByText(advice)).toHaveCount(0);
      await context.close();
    }
  });
});

test("nothing about a device is stored but a hash", async ({ page, context }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  const secret = (await context.cookies()).find((cookie) => cookie.name === "__Host-device")!.value;
  const [row] = await db()`select l::text as all from app.links l where id = ${juan.id}::uuid`;
  expect(row!.all).not.toContain(secret);
  expect(row!.all).not.toContain(Buffer.from(secret).toString("hex"));
  expect(row!.all).not.toContain(Buffer.from(secret, "base64url").toString("hex"));
  expect(row!.all).not.toContain(juan.path.slice("/join/".length));
});

test("[personal-links/links-that-don-t-work#replaced-removed-or-made-up] before the scripts load", async ({ browser }) => {
  const { id, juan, vale } = await anasGame(await account());
  const { context, page } = await otherDevice(browser, { javaScriptEnabled: false });
  await join(page, vale.path);
  const valesPage = page.url();
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  // Replaced while the question was on the screen.
  await replaceLink(id, "Juan");
  await replaceLink(id, "Vale");
  await yes(page).click();
  await expect(heading(page)).toHaveText(DEAD);
  for (const path of [juan.path, vale.path, valesPage, "/join/inventado", "/join"]) {
    expect((await page.goto(path))!.status(), path).toBe(404);
    await expect(heading(page), path).toHaveText(DEAD);
    await expect(page.getByText("Puede que esté incompleto o que haya uno más nuevo."), path).toBeVisible();
  }
  await context.close();
});

test("a link replaced while its question is open says so, on a page loaded afresh", async ({ page }) => {
  const { id, juan } = await anasGame(await account());
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await replaceLink(id, "Juan");
  await page.evaluate(() => Object.assign(window, { before: true }));
  await yes(page).click();
  await expect(heading(page)).toHaveText(DEAD);
  // Loaded in full, so the browser and a screen reader start from the top, as on any page.
  expect(await page.evaluate(() => "before" in window)).toBe(false);
});
