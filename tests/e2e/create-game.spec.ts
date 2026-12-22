import { expect, test } from "../support/test";
import { signedInDevice } from "../support/e2e";
import { expectError, fillNewGame, gameOf, heading, inDays, inWords, lastDay, open, people, signOutElsewhere, slowly, storedGames, storedNames, today } from "../support/games";

const create = "Crear juego";
const AMOUNT = "Escribí un monto en pesos, sin centavos. Por ejemplo, 15.000.";
const RANGE = "Elegí una fecha entre hoy y dentro de un año.";

test("[games/create-a-game#game-created]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await page.goto("/games");
  await page.getByRole("link", { name: "Crear un juego" }).click({ timeout: 5000 });
  await fillNewGame(page, { from: "15000", to: "$ 25.000" });
  await expect(page.getByLabel("Yo también participo")).toBeChecked();
  await page.getByRole("button", { name: create }).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(page).toHaveURL(/\/games\/[0-9a-f-]{36}$/);
  await expect(page.getByText(`Entrega: ${inWords(inDays(30))}`)).toBeVisible();
  await expect(page.getByText("Presupuesto: de $ 15.000 a $ 25.000")).toBeVisible();
  await expect(people(page)).toHaveText([/^AAna \(vos\)Organizás y jugás$/]);
  expect(await storedGames(accountId)).toMatchObject([{ name: "Navidad en familia", date: inDays(30), min: 15_000, max: 25_000 }]);
});

test("[games/create-a-game#only-the-required-details]", async ({ page, context }) => {
  await signedInDevice(context);
  await fillNewGame(page);
  await page.getByRole("button", { name: create }).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(page.getByText("Entrega:")).toBeVisible();
  await expect(page.getByText("Presupuesto")).toHaveCount(0);
});

for (const { end, ends, text } of [
  { end: "Hasta", ends: { to: "25.000" }, text: "Presupuesto: hasta $ 25.000" },
  { end: "Desde", ends: { from: "15.000" }, text: "Presupuesto: desde $ 15.000" },
]) {
  test(`[games/create-a-game#one-end-of-the-budget] only ${end}`, async ({ page, context }) => {
    await signedInDevice(context);
    await fillNewGame(page, ends);
    await page.getByRole("button", { name: create }).click();
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  });
}

test("[games/create-a-game#organizer-who-doesn-t-play]", async ({ page, context }) => {
  await signedInDevice(context);
  await fillNewGame(page);
  await page.getByText("Yo también participo").click();
  await page.getByRole("button", { name: create }).click();
  await expect(people(page)).toHaveText([/Ana \(vos\)Organizás, no jugás/]);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Todavía no juega nadie");
  await expect(page.getByText("Hacen falta al menos 3 para jugar.")).toBeVisible();
});

test("[games/create-a-game#missing-names]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await fillNewGame(page, { name: "  ", you: "", from: "15.000" });
  await page.getByText("Yo también participo").click();
  await page.getByRole("button", { name: create }).click();
  await expectError(page, "Nombre del juego", "Ponele un nombre al juego.");
  await expectError(page, "Tu nombre", "Escribí tu nombre.");
  await expect(page.getByLabel("Nombre del juego")).toBeFocused();
  // Everything typed is still there, the checkbox included.
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveValue(inDays(30));
  await expect(page.getByLabel("Desde")).toHaveValue("15.000");
  await expect(page.getByLabel("Yo también participo")).not.toBeChecked();
  expect(await storedGames(accountId)).toHaveLength(0);
});

test("[games/create-a-game#date-out-of-range] the date picker offers today to one year from today", async ({ page, context }) => {
  await signedInDevice(context);
  await open(page, "/games/new", "Nuevo juego");
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveAttribute("min", today());
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveAttribute("max", lastDay());
});

test("nothing can be typed, and lost, while the game is being created", async ({ page, context }) => {
  await signedInDevice(context);
  await fillNewGame(page, { name: "" });
  await slowly(page);
  await page.getByRole("button", { name: create }).click();
  await expect(page.getByRole("button", { name: "Creando…" })).toBeVisible();
  for (const field of ["Nombre del juego", "Tu nombre", "Fecha de entrega de los regalos", "Desde", "Hasta"]) {
    await expect(page.getByLabel(field)).not.toBeEditable();
  }
  await page.getByText("Yo también participo").click();
  await expect(page.getByLabel("Yo también participo")).toBeChecked();
  await expectError(page, "Nombre del juego", "Ponele un nombre al juego.");
  await expect(page.getByLabel("Yo también participo")).toBeChecked();
  await expect(page.getByLabel("Tu nombre")).toBeEditable();
});

test("a huge pasted name keeps the form and what was typed", async ({ page, context }) => {
  await signedInDevice(context);
  await fillNewGame(page, { from: "15.000" });
  // More than Next.js accepts in one request, pasted as a person would.
  await page.getByLabel("Nombre del juego").focus();
  await page.getByLabel("Nombre del juego").evaluate((field, text) => {
    (field as HTMLInputElement).select();
    document.execCommand("insertText", false, text);
  }, "n".repeat(1_200_000));
  await page.getByRole("button", { name: create }).click();
  await expectError(page, "Nombre del juego", "El nombre puede tener hasta 60 caracteres.");
  await expect(page.getByLabel("Desde")).toHaveValue("15.000");
});

for (const { id, typed, label, error } of [
  { id: "name-too-long", typed: { name: "n".repeat(61) }, label: "Nombre del juego", error: "El nombre puede tener hasta 60 caracteres." },
  { id: "organizer-s-name-too-long", typed: { you: "n".repeat(41) }, label: "Tu nombre", error: "Tu nombre puede tener hasta 40 caracteres." },
  { id: "budget-upside-down", typed: { from: "25000", to: "15000" }, label: "Desde", error: "El «desde» no puede ser más que el «hasta»." },
]) {
  test(`[games/create-a-game#${id}]`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    await fillNewGame(page, typed);
    await page.getByRole("button", { name: create }).click();
    await expectError(page, label, error);
    await expect(page.getByLabel(label)).toBeFocused();
    expect(await storedGames(accountId)).toHaveLength(0);
  });
}

test("[games/create-a-game#date-out-of-range]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const nextYear = `${Number(today().slice(0, 4)) + 1}${today().slice(4)}`;
  const dayAfter = new Date(Date.parse(`${nextYear}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
  for (const date of ["", inDays(-1), dayAfter]) {
    await fillNewGame(page, { date });
    await page.getByRole("button", { name: create }).click();
    await expectError(page, "Fecha de entrega de los regalos", RANGE);
  }
  expect(await storedGames(accountId)).toHaveLength(0);
});

test("[games/create-a-game#budget-that-isn-t-a-whole-amount]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  for (const ends of [{ from: "20 lucas" }, { to: "0" }, { from: "15000,50", to: "20000" }]) {
    await fillNewGame(page, ends);
    await page.getByRole("button", { name: create }).click();
    await expectError(page, "Desde", AMOUNT);
    await expectError(page, "Hasta", AMOUNT);
  }
  expect(await storedGames(accountId)).toHaveLength(0);
});

test("[games/create-a-game#too-many-games]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  for (let i = 0; i < 19; i++) await gameOf(accountId, { name: `Juego ${i}` });
  await fillNewGame(page, { name: "El veinte" });
  await page.getByRole("button", { name: create }).click();
  await expect(heading(page)).toHaveText("El veinte");
  await fillNewGame(page, { name: "El veintiuno" });
  await page.getByRole("button", { name: create }).click();
  await expect(page.getByText("Ya tenés 20 juegos, el máximo por cuenta.")).toBeVisible();
  await expect(page.getByLabel("Nombre del juego")).toHaveValue("El veintiuno");
  expect(await storedGames(accountId)).toHaveLength(20);
});

test("[games/create-a-game#games-created-at-the-same-time]", async ({ context }) => {
  const { accountId } = await signedInDevice(context);
  for (let i = 0; i < 19; i++) await gameOf(accountId, { name: `Juego ${i}` });
  const tabs = await Promise.all(Array.from({ length: 5 }, () => context.newPage()));
  for (const tab of tabs) await fillNewGame(tab, { name: "A la vez" });
  await Promise.all(tabs.map((tab) => tab.getByRole("button", { name: create }).click()));
  const refused = "Ya tenés 20 juegos, el máximo por cuenta.";
  await Promise.all(tabs.map((tab) => expect(tab.getByText(refused).or(heading(tab).filter({ hasText: "A la vez" }))).toBeVisible()));
  expect(await storedGames(accountId)).toHaveLength(20);
});

test("[games/only-the-organizer-can-open-a-game#signed-out-device-opens-a-game]", async ({ page, context, browser, baseURL }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  // The addresses exist for its organizer.
  await open(page, "/games/new", "Nuevo juego");
  await open(page, `/games/${id}`, "Navidad en familia");
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await open(page, `/games/${id}/people/new`, "Agregar personas");
  const signedOut = await browser.newContext({ baseURL });
  const other = await signedOut.newPage();
  for (const path of ["/games/new", `/games/${id}`, `/games/${id}/edit`, `/games/${id}/people/new`]) {
    await other.goto(path);
    await expect(other, path).toHaveURL(/\/sign-in$/);
  }
  await signedOut.close();
});

test("[games/only-the-organizer-can-open-a-game#signed-out-device-sends-a-change] creating", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await fillNewGame(page);
  await signOutElsewhere(accountId);
  await page.getByRole("button", { name: create }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(heading(page)).toHaveText("¿Cuál es tu email?");
  expect(await storedGames(accountId)).toHaveLength(0);
});
