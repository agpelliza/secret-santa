import { expect, test } from "../support/test";
import { account, SESSION_COOKIE, signedInDevice } from "../support/e2e";
import { heading, open, options, people, signOutElsewhere, storedNames, submitTwice } from "../support/games";
import { anasGame, DEVICE_COOKIE, join, linkOf, OOPS, opening, otherDevice, seeing, using, without, yes } from "../support/links";

test("[personal-links/failures-with-a-link#confirming-fails]", async ({ page }) => {
  const { id, juan } = await anasGame(await account());
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await without(using, async () => {
    await yes(page).click();
    await expect(page.getByText(OOPS)).toBeVisible();
  });
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  expect((await linkOf(id, "Juan")).used).toBe(false);
  await yes(page).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
});

test("[personal-links/failures-with-a-link#opening-a-link-fails]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await without(opening, async () => {
    await page.goto(juan.path);
    await expect(heading(page)).toHaveText("Algo salió mal");
  });
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await join(page, juan.path);
  await without(seeing, async () => {
    await page.reload();
    await expect(heading(page)).toHaveText("Algo salió mal");
  });
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
});

test("[personal-links/failures-with-a-link#tapping-yes-twice]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  let sent = 0;
  await page.route("**/join/**", async (route) => {
    if (route.request().method() === "POST") {
      sent++;
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    await route.continue();
  });
  await page.goto(juan.path);
  await yes(page).dblclick({ timeout: 5000 });
  await expect(yes(page)).toHaveText("Entrando…");
  await expect(yes(page)).toHaveAttribute("aria-busy", "true");
  await yes(page).click({ force: true });
  await expect(heading(page)).toHaveText("Navidad en familia");
  expect(sent).toBe(1);
});

test("[personal-links/failures-with-a-link#tapping-yes-twice] at the same moment", async ({ page }) => {
  const { juan } = await anasGame(await account());
  let sent = 0;
  page.on("request", (request) => { if (request.method() === "POST") sent++; });
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await submitTwice(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  expect(sent).toBe(1);
});

for (const retry of ["taps again", "opens the link again"]) {
  test(`[personal-links/failures-with-a-link#the-answer-is-lost-on-the-way] ${retry}`, async ({ page }) => {
    const { id, juan } = await anasGame(await account());
    await page.goto(juan.path);
    await expect(heading(page)).toHaveText("¿Sos Juan?");
    // The server gets the request and uses the link, but its answer never arrives.
    await page.route("**/join/**", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await route.fetch({ maxRedirects: 0 });
      await route.abort();
    });
    await yes(page).click();
    await expect(page.getByText(OOPS)).toBeVisible();
    await expect(heading(page)).toHaveText("¿Sos Juan?");
    expect((await linkOf(id, "Juan")).used).toBe(true);
    await page.unroute("**/join/**");
    if (retry === "taps again") await yes(page).click();
    else await page.goto(juan.path);
    await expect(heading(page)).toHaveText("Navidad en familia");
  });
}

test("[personal-links/failures-with-a-link#a-browser-that-keeps-no-cookies]", async ({ page, context, browser }) => {
  const { id, juan } = await anasGame(await account());
  // Every page load sets the cookie again, so none may run on its own after it is cleared.
  await page.route("**/join/**", (route) => (route.request().headers()["next-router-prefetch"] ? route.abort() : route.continue()));
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("¿Sos Juan?");
  await context.clearCookies({ name: DEVICE_COOKIE });
  await yes(page).click();
  await expect(page.getByText("No pudimos guardar tu lugar en este navegador. Volvé a abrir el link, o abrilo en otro navegador.")).toBeVisible();
  expect((await linkOf(id, "Juan")).used).toBe(false);
  const { context: other, page: phone } = await otherDevice(browser);
  await join(phone, juan.path);
  await other.close();
});

test("[personal-links/the-participant-s-page#a-participant-sends-a-change]", async ({ page, context }) => {
  // The requests are Ana's own, sent from a browser that by then holds only Juan's link.
  const { accountId, email } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await context.clearCookies({ name: SESSION_COOKIE });
  await join(page, juan.path);
  const before = [await linkOf(id, "Juan"), await linkOf(id, "Vale")];
  const dialog = page.getByRole("dialog");
  const changes: [string, string, () => Promise<void>][] = [
    [`/games/${id}/edit`, "Editar el juego", async () => { await page.getByLabel("Nombre del juego").fill("Robado"); await page.getByRole("button", { name: "Guardar" }).click(); }],
    [`/games/${id}/people/new`, "Agregar personas", async () => { await page.getByLabel("Nombres").fill("Intruso"); await page.getByRole("button", { name: "Agregar" }).click(); }],
    [`/games/${id}`, "Navidad en familia", async () => { await options(page, "Vale"); await dialog.getByRole("button", { name: "Quitar del juego" }).click(); }],
    [`/games/${id}`, "Navidad en familia", async () => { await options(page, "Vale"); await dialog.getByRole("button", { name: "Hacer un link nuevo" }).click(); }],
    [`/games/${id}`, "Navidad en familia", async () => { await page.getByRole("button", { name: "Mandar link a Vale" }).click(); }],
  ];
  for (const [path, title, change] of changes) {
    await signedInDevice(context, email);
    await open(page, path, title);
    // Signed out on the server: a page still loading could put a cleared cookie back.
    await signOutElsewhere(accountId);
    await change();
    await expect(page, path).toHaveURL(/\/sign-in$/);
  }
  expect(await storedNames(id)).toEqual(["Ana", "Juan", "Vale"]);
  expect([await linkOf(id, "Juan"), await linkOf(id, "Vale")]).toEqual(before);
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(people(page)).toHaveCount(3);
});
