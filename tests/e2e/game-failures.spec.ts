import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { fillNewGame, gameOf, heading, inDays, open, people, storedGames, storedNames } from "../support/games";

const OOPS = "Algo salió mal. Probá de nuevo en unos minutos.";

/** Rights to take away from `app`, as if the database failed at that point, and how to give each back. */
const signingIn = { what: "checking who is signed in", take: "revoke execute on function app.session_account(bytea) from app", back: "grant execute on function app.session_account(bytea) to app" };
const membersInsert = { what: "saving the people", take: "revoke insert on app.members from app", back: "grant insert (game_id, name, organizer, plays) on app.members to app" };
const membersUpdate = { what: "saving the organizer", take: "revoke update on app.members from app", back: "grant update (name, plays) on app.members to app" };
const membersDelete = { what: "removing the person", take: "revoke delete on app.members from app", back: "grant delete on app.members to app" };
const gamesSelect = { what: "reading the game", take: "revoke select on app.games from app", back: "grant select on app.games to app" };

async function without(right: { take: string; back: string }, run: () => Promise<void>) {
  await db().unsafe(right.take);
  try {
    await run();
  } finally {
    await db().unsafe(right.back);
  }
}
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
      await page.getByRole("button", { name: "Quitar a Juan" }).click();
      await oops(page);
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

/** Slows down the page's own requests, so a second tap lands while the first is running. */
const slowly = (page: Page) =>
  page.route("**/games/**", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });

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

  const remove = page.getByRole("button", { name: "Quitar a Juan" });
  await remove.dblclick();
  await expect(remove).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("button", { name: "Quitar a Vale" })).not.toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("button", { name: "Quitar a Vale" })).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByRole("status")).toHaveText("Quitamos a Juan.");

  await page.getByRole("link", { name: "Editar" }).click();
  const save = page.getByRole("button", { name: /Guardar|Guardando…/ });
  await save.dblclick();
  await expect(save).toHaveText("Guardando…");
  await expect(heading(page)).toHaveText("Navidad en familia");
  expect(sent).toBe(3);
});
