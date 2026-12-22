import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { signedInDevice } from "../support/e2e";
import { fillNewGame, gameOf, heading, inDays, open, options, people, removeSomeone, slowly, storedGames, storedNames, submitTwice } from "../support/games";
import { OOPS, without } from "../support/links";

/** Rights to take away from `app`, as if the database failed at that point, and how to give each back. */
const signingIn = { what: "checking who is signed in", take: "revoke execute on function app.session_account(bytea) from app", back: "grant execute on function app.session_account(bytea) to app" };
const membersInsert = { what: "saving the people", take: "revoke insert on app.members from app", back: "grant insert (game_id, name, organizer, plays) on app.members to app" };
const membersUpdate = { what: "saving the organizer", take: "revoke update on app.members from app", back: "grant update (name, plays) on app.members to app" };
const membersDelete = { what: "removing the person", take: "revoke delete on app.members from app", back: "grant delete on app.members to app" };
const gamesSelect = { what: "reading the game", take: "revoke select on app.games from app", back: "grant select on app.games to app" };

const oops = (page: Page) => expect(page.getByRole("alert").filter({ hasText: OOPS })).toBeVisible();

// Each fails after the game itself was inserted or changed, so nothing of it may be left.
for (const right of [membersInsert, signingIn]) {
  test(`[games/failures-with-a-game#creating-fails] ${right.what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    await fillNewGame(page, { from: "15.000", to: "25.000" });
    await page.getByText("Yo también participo").click();
    await without(right, async () => {
      await page.getByRole("button", { name: "Crear juego" }).click();
      await oops(page);
    });
    await expect(page.getByLabel("Nombre del juego")).toHaveValue("Navidad en familia");
    await expect(page.getByLabel("Tu nombre")).toHaveValue("Ana");
    await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveValue(inDays(30));
    await expect(page.getByLabel("Desde")).toHaveValue("15.000");
    await expect(page.getByLabel("Hasta")).toHaveValue("25.000");
    await expect(page.getByLabel("Yo también participo")).not.toBeChecked();
    expect(await storedGames(accountId)).toHaveLength(0);
    // It works once the database does.
    await page.getByRole("button", { name: "Crear juego" }).click();
    await expect(heading(page)).toHaveText("Navidad en familia");
  });
}

for (const right of [membersUpdate, signingIn]) {
  test(`[games/failures-with-a-game#creating-fails] editing: ${right.what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const id = await gameOf(accountId);
    await open(page, `/games/${id}/edit`, "Editar el juego");
    await page.getByLabel("Nombre del juego").fill("Reyes");
    await page.getByLabel("Tu nombre").fill("Anita");
    await without(right, async () => {
      await page.getByRole("button", { name: "Guardar" }).click();
      await oops(page);
    });
    await expect(page.getByLabel("Nombre del juego")).toHaveValue("Reyes");
    await expect(page.getByLabel("Tu nombre")).toHaveValue("Anita");
    expect(await storedGames(accountId)).toMatchObject([{ name: "Navidad en familia" }]);
    expect(await storedNames(id)).toEqual(["Ana"]);
  });
}

for (const right of [membersInsert, signingIn]) {
  test(`[games/failures-with-a-game#adding-people-fails] ${right.what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const id = await gameOf(accountId);
    const list = "Pedro, Pablo, Vale\nBill\nJuan";
    await open(page, `/games/${id}/people/new`, "Agregar personas");
    await page.getByLabel("Nombres").fill(list);
    await without(right, async () => {
      await page.getByRole("button", { name: "Agregar" }).click();
      await oops(page);
    });
    await expect(page.getByLabel("Nombres")).toHaveValue(list);
    expect(await storedNames(id)).toEqual(["Ana"]);
  });
}

for (const right of [membersDelete, signingIn]) {
  test(`[games/failures-with-a-game#removing-someone-fails] ${right.what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const id = await gameOf(accountId, { people: ["Juan"] });
    await open(page, `/games/${id}?added=1`, "Navidad en familia");
    await without(right, async () => {
      await removeSomeone(page, "Juan");
      await oops(page);
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.getByRole("button", { name: "Opciones de Juan" })).toBeFocused();
    });
    await expect(page.getByRole("status")).toHaveCount(0);
    await expect(people(page).locator("b")).toHaveText(["Ana (vos)", "Juan"]);
    expect(await storedNames(id)).toEqual(["Ana", "Juan"]);
  });
}

for (const right of [gamesSelect, signingIn]) {
  test(`[games/failures-with-a-game#opening-a-game-fails] ${right.what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const id = await gameOf(accountId);
    await without(right, async () => {
      await page.goto(`/games/${id}`);
      await expect(heading(page)).toHaveText("Algo salió mal");
      await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
    });
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(heading(page)).toHaveText("Navidad en familia");
  });
}

test("[games/failures-with-a-game#pressing-create-twice]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await fillNewGame(page);
  await slowly(page);
  const button = page.getByRole("button", { name: /Crear juego|Creando…/ });
  await button.click();
  await expect(button).toHaveText("Creando…");
  await expect(button).toHaveAttribute("aria-busy", "true");
  await button.click({ force: true });
  await expect(heading(page)).toHaveText("Navidad en familia");
  await page.waitForTimeout(1500);
  expect(await storedGames(accountId)).toHaveLength(1);
});

test("the other buttons show they are working, and send once", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await slowly(page);
  let sent = 0;
  page.on("request", (request) => { if (request.method() === "POST") sent++; });

  await open(page, `/games/${id}/people/new`, "Agregar personas");
  await page.getByLabel("Nombres").fill("Pedro");
  const add = page.getByRole("button", { name: /Agregar|Agregando…/ });
  await add.dblclick();
  await expect(add).toHaveText("Agregando…");
  await expect(page.getByRole("status")).toHaveText("Agregamos a 1 persona.");

  await options(page, "Juan");
  const newLink = page.getByRole("button", { name: /Hacer un link nuevo|Haciendo el link…/ });
  await newLink.dblclick();
  await expect(newLink).toHaveText("Haciendo el link…");
  await expect(newLink).toHaveAttribute("aria-busy", "true");
  // The other change waits, and doesn't say it is being made.
  const remove = page.getByRole("button", { name: /Quitar del juego|Quitando…/ });
  await expect(remove).toHaveText("Quitar del juego");
  await expect(remove).toHaveAttribute("aria-disabled", "true");
  await remove.click({ force: true });
  await expect(page.getByRole("dialog")).toBeHidden();
  await options(page, "Juan");
  await remove.dblclick();
  await expect(remove).toHaveText("Quitando…");
  await expect(page.getByRole("status")).toHaveText("Quitamos a Juan.");

  await page.getByRole("link", { name: "Editar" }).click();
  const save = page.getByRole("button", { name: /Guardar|Guardando…/ });
  await save.dblclick();
  await expect(save).toHaveText("Guardando…");
  await expect(heading(page)).toHaveText("Navidad en familia");
  expect(sent).toBe(4);
});

/** Cuts the connection for the page's own requests that change something, before or after the server has them. */
const cutOff = (page: Page, when: "before" | "after" = "before") =>
  page.route("**/*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    if (when === "after") await route.fetch({ maxRedirects: 0 });
    return route.abort();
  });

test("[games/failures-with-a-game#the-connection-drops-while-saving]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  const list = "Pedro, Pablo, Vale\nBill\nSol";
  await open(page, `/games/${id}/people/new`, "Agregar personas");
  await page.getByLabel("Nombres").fill(list);
  await cutOff(page);
  await page.getByRole("button", { name: "Agregar" }).click();
  await oops(page);
  await expect(page.getByLabel("Nombres")).toHaveValue(list);
  // Once the connection is back, the same list is added.
  await page.unroute("**/*");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(people(page)).toHaveCount(7);
  await cutOff(page);
  await removeSomeone(page, "Juan");
  await oops(page);
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(people(page).nth(1).locator("b")).toHaveText("Juan");
  await page.unroute("**/*");
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await page.getByLabel("Nombre del juego").fill("Reyes");
  await cutOff(page);
  await page.getByRole("button", { name: "Guardar" }).click();
  await oops(page);
  await expect(page.getByLabel("Nombre del juego")).toHaveValue("Reyes");
});

test("[games/failures-with-a-game#the-connection-drops-while-creating]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await fillNewGame(page, { from: "15.000" });
  await page.getByText("Yo también participo").click();
  await cutOff(page, "after");
  await page.getByRole("button", { name: "Crear juego" }).click();
  await expect(page.getByText("No sabemos si el juego se creó. Fijate en Mis juegos antes de probar de nuevo.")).toBeVisible();
  await expect(page.getByLabel("Nombre del juego")).toHaveValue("Navidad en familia");
  await expect(page.getByLabel("Tu nombre")).toHaveValue("Ana");
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveValue(inDays(30));
  await expect(page.getByLabel("Desde")).toHaveValue("15.000");
  await expect(page.getByLabel("Yo también participo")).not.toBeChecked();
  // This time it had been created, as the message warns.
  expect(await storedGames(accountId)).toHaveLength(1);
});

test("[games/failures-with-a-game#pressing-create-twice] at the same moment", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await fillNewGame(page, {});
  await submitTwice(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  expect(await storedGames(accountId)).toHaveLength(1);
});
