import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { askForCode, db, freshEmail, moveTimeBack, signedInDevice, typeCode } from "../support/e2e";
import { expectError, fillNewGame, gameOf, heading, inDays, inWords, open, people, signOutElsewhere, slowly, somePeople, storedNames } from "../support/games";

const REPEATED = "Ya hay alguien con ese nombre. Agregale el apellido o un apodo.";
const preview = (page: Page) => page.getByRole("status");
const add = (page: Page) => page.getByRole("button", { name: "Agregar" }).click();

/** Opens a game's add-people page from the game, and writes a list. */
async function writeList(page: Page, game: string, list: string) {
  await open(page, `/games/${game}`, "Navidad en familia");
  await page.getByRole("link", { name: "Agregar personas" }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText("Agregar personas");
  await page.getByLabel("Nombres").fill(list);
}
const names = (page: Page) => people(page).locator("b");

test("[participants/add-people#add-one-person]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await writeList(page, id, "Juan");
  await expect(preview(page)).toHaveText("Vamos a agregar a 1 persona: Juan.");
  await add(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(names(page)).toHaveText(["Ana (vos)", "Juan"]);
  await expect(page.getByRole("status")).toHaveText("Agregamos a 1 persona.");
  // No name goes in the address.
  expect(page.url()).not.toContain("Juan");
});

for (const { id, list, shown, stored } of [
  { id: "paste-a-list", list: "Pedro, Pablo; Vale y Bill\nMaría José", shown: "Vamos a agregar a 5 personas: Pedro, Pablo, Vale, Bill y María José.", stored: ["Pedro", "Pablo", "Vale", "Bill", "María José"] },
  { id: "numbered-or-bulleted-list", list: "1. Pedro\n- Pablo\n• Vale\n2) Bill", shown: "Vamos a agregar a 4 personas: Pedro, Pablo, Vale y Bill.", stored: ["Pedro", "Pablo", "Vale", "Bill"] },
  { id: "list-written-as-a-sentence", list: "Pedro, Vale, y Juan e Inés y\nBill", shown: "Vamos a agregar a 5 personas: Pedro, Vale, Juan, Inés y Bill.", stored: ["Pedro", "Vale", "Juan", "Inés", "Bill"] },
  { id: "list-from-a-spreadsheet", list: "Juan\tPérez\nVale\tGómez", shown: "Vamos a agregar a 2 personas: Juan Pérez y Vale Gómez.", stored: ["Juan Pérez", "Vale Gómez"] },
]) {
  test(`[participants/add-people#${id}]`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const game = await gameOf(accountId);
    await writeList(page, game, list);
    await expect(preview(page)).toHaveText(shown);
    await add(page);
    await expect(names(page)).toHaveText(["Ana (vos)", ...stored]);
    await expect(page.getByRole("status")).toHaveText(`Agregamos a ${stored.length} personas.`);
    expect(await storedNames(game)).toEqual(["Ana", ...stored]);
  });
}

test("[participants/add-people#list-with-emails]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await writeList(page, id, "Juan Pérez<juan@ejemplo.com>, vale@ejemplo.com, Pablo pablo@ejemplo.com");
  await add(page);
  await expect(names(page)).toHaveText(["Ana (vos)", "Juan Pérez", "Pablo"]);
  // No column of either table holds an email.
  const stored = JSON.stringify([
    await db()`select g.* from app.games g where id = ${id}::uuid`,
    await db()`select m.* from app.members m where game_id = ${id}::uuid`,
  ]);
  expect(stored).toContain("Juan Pérez");
  expect(stored).not.toContain("@");
  expect(stored).not.toContain("ejemplo");
});

for (const { list, title } of [{ list: "", title: "empty" }, { list: ", ,", title: "only commas" }]) {
  test(`[participants/add-people#nothing-to-add] ${title}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const id = await gameOf(accountId);
    await writeList(page, id, list);
    await expect(preview(page)).toHaveText("");
    await add(page);
    await expectError(page, "Nombres", "Escribí al menos un nombre.");
    await expect(page.getByLabel("Nombres")).toBeFocused();
    expect(await storedNames(id)).toEqual(["Ana"]);
  });
}

test("[participants/add-people#person-s-name-too-long]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  const list = `Vale, ${"n".repeat(41)}`;
  await writeList(page, id, "Vale");
  await expect(preview(page)).toHaveText("Vamos a agregar a 1 persona: Vale.");
  await page.getByLabel("Nombres").fill(list);
  await expect(preview(page)).toHaveText("");
  await add(page);
  await expectError(page, "Nombres", "Cada nombre puede tener hasta 40 caracteres.");
  await expect(page.getByLabel("Nombres")).toHaveValue(list);
  await expect(page.getByText("Vamos a agregar")).toHaveCount(0);
  expect(await storedNames(id)).toEqual(["Ana"]);
});

test("[participants/add-people#list-too-long]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  const error = "La lista es demasiado larga. Pegá hasta 20.000 caracteres.";
  // 20.001 characters, counting each new line as one, though a form sends it as two.
  const list = `Vale${"\n".repeat(200)}${" ".repeat(19_797)}`;
  await writeList(page, id, list);
  await add(page);
  await expectError(page, "Nombres", error);
  await expect(page.getByLabel("Nombres")).toHaveValue(list);
  // Too big for Next.js to accept at all: the browser stops it, and nothing is lost.
  const huge = "Vale, ".repeat(200_000);
  await page.getByLabel("Nombres").evaluate((field, value) => { (field as HTMLTextAreaElement).value = value; }, huge);
  await add(page);
  await expectError(page, "Nombres", error);
  expect((await page.getByLabel("Nombres").inputValue()).length).toBe(huge.length);
  expect(await storedNames(id)).toEqual(["Ana"]);
  // One character less fits.
  await page.getByLabel("Nombres").fill(list.slice(1));
  await add(page);
  await expect(names(page)).toHaveText(["Ana (vos)", "ale"]);
});

test("[participants/add-people#names-shown-as-text]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await writeList(page, await gameOf(accountId), "<b>Ana</b>");
  await expect(preview(page)).toHaveText("Vamos a agregar a 1 persona: <b>Ana</b>.");
  await add(page);
  await expect(names(page)).toHaveText(["Ana (vos)", "<b>Ana</b>"]);
});

test("[participants/no-repeated-names#someone-already-in-the-game]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  await writeList(page, id, "juan, Vale");
  await expect(preview(page)).toHaveText("Vamos a agregar a 1 persona: Vale. Salteamos 1 nombre repetido.");
  await add(page);
  await expect(page.getByRole("status")).toHaveText("Agregamos a 1 persona. Salteamos 1 nombre repetido.");
  expect(await storedNames(id)).toEqual(["Ana", "Juan", "Vale"]);
});

test("[participants/no-repeated-names#repeated-within-the-list]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await writeList(page, id, "Vale, Pablo, VALE");
  await add(page);
  await expect(page.getByRole("status")).toHaveText("Agregamos a 2 personas. Salteamos 1 nombre repetido.");
  expect(await storedNames(id)).toEqual(["Ana", "Vale", "Pablo"]);
});

test("[participants/no-repeated-names#only-repeated-names]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  await writeList(page, id, "Juan");
  await add(page);
  await expectError(page, "Nombres", REPEATED);
  await expect(page.getByLabel("Nombres")).toHaveValue("Juan");
  expect(await storedNames(id)).toEqual(["Ana", "Juan"]);
});

test("[participants/no-repeated-names#same-name-in-two-games]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await gameOf(accountId, { people: ["Juan"] });
  await writeList(page, await gameOf(accountId), "Juan");
  await add(page);
  await expect(names(page)).toHaveText(["Ana (vos)", "Juan"]);
});

test("[participants/limit-of-people#list-over-the-limit]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: somePeople(47) });
  await writeList(page, id, "Pedro, Pablo, Vale");
  await add(page);
  await expectError(page, "Nombres", "Un juego puede tener hasta 50 personas. Podés agregar 2 más.");
  await expect(page.getByLabel("Nombres")).toHaveValue("Pedro, Pablo, Vale");
  await expect(page.getByText("Vamos a agregar")).toHaveCount(0);
  expect(await storedNames(id)).toHaveLength(48);
  await page.getByLabel("Nombres").fill("Pedro, Pablo");
  await add(page);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 50 personas");
});

test("[participants/limit-of-people#list-over-the-limit] says how many more fit, and no preview, when the game changed meanwhile", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: somePeople(40) });
  await writeList(page, id, "Pedro, Pablo, Vale, Bill, Sol, Juan");
  await expect(preview(page)).toHaveText(/^Vamos a agregar a 6 personas/);
  await db()`insert into app.members (game_id, name) values (${id}::uuid, 'Uno'), (${id}::uuid, 'Dos'), (${id}::uuid, 'Tres'), (${id}::uuid, 'Cuatro')`;
  await add(page);
  await expectError(page, "Nombres", "Un juego puede tener hasta 50 personas. Podés agregar 5 más.");
  await expect(page.getByText("Vamos a agregar")).toHaveCount(0);
  await expect(page.getByLabel("Nombres")).toHaveValue("Pedro, Pablo, Vale, Bill, Sol, Juan");
});

test("[participants/no-repeated-names#only-repeated-names] added from another tab meanwhile", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await writeList(page, id, "Juan");
  await expect(preview(page)).toHaveText("Vamos a agregar a 1 persona: Juan.");
  await db()`insert into app.members (game_id, name) values (${id}::uuid, 'Juan')`;
  await add(page);
  await expectError(page, "Nombres", REPEATED);
  await expect(page.getByText("Vamos a agregar")).toHaveCount(0);
});

test("typing while a list is being added changes nothing, so the preview never promises what isn't in the field", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await writeList(page, await gameOf(accountId, { people: ["Juan"] }), "Juan");
  await slowly(page);
  await add(page);
  await expect(page.getByRole("button", { name: "Agregando…" })).toBeVisible();
  await page.getByLabel("Nombres").focus();
  await page.keyboard.type(" Pérez");
  await expectError(page, "Nombres", REPEATED);
  await expect(page.getByLabel("Nombres")).toHaveValue("Juan");
  // Longer than the preview waits after the last key.
  await page.waitForTimeout(500);
  await expect(preview(page)).toBeEmpty();
  // The field can be corrected afterwards.
  await page.getByLabel("Nombres").fill("Juan Pérez");
  await expect(preview(page)).toHaveText("Vamos a agregar a 1 persona: Juan Pérez.");
});

test("a list written before the page finishes loading has its preview too", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await page.route("**/*.js*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto(`/games/${id}/people/new`, { waitUntil: "commit" });
  await page.getByLabel("Nombres").fill("Juan, Vale");
  await expect(preview(page)).toBeEmpty();
  await expect(preview(page)).toHaveText("Vamos a agregar a 2 personas: Juan y Vale.", { timeout: 10_000 });
});

test("going back after adding someone shows them, not an older page", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await writeList(page, await gameOf(accountId, { people: ["Vale"] }), "Juan");
  await add(page);
  await expect(names(page)).toHaveText(["Ana (vos)", "Vale", "Juan"]);
  await page.goBack();
  await expect(heading(page)).toHaveText("Agregar personas");
  await page.goBack();
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(names(page)).toHaveText(["Ana (vos)", "Vale", "Juan"]);
});

test("[participants/limit-of-people#game-already-full]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: somePeople(49) });
  await writeList(page, id, "Vale");
  await add(page);
  await expectError(page, "Nombres", "Este juego ya tiene 50 personas, el máximo.");
  expect(await storedNames(id)).toHaveLength(50);
});

test("[participants/limit-of-people#lists-sent-at-the-same-time]", async ({ context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: somePeople(44) });
  const tabs = await Promise.all([1, 2, 3].map(() => context.newPage()));
  for (const [i, tab] of tabs.entries()) await writeList(tab, id, somePeople(5).map((name) => `${name} de la lista ${i}`).join("\n"));
  await Promise.all(tabs.map(add));
  const full = "Este juego ya tiene 50 personas, el máximo.";
  await Promise.all(tabs.map((tab) => expect(tab.getByText(full).or(tab.getByText("Agregamos a 5 personas."))).toBeVisible()));
  const added = (await storedNames(id)).slice(45).map((name) => name.slice(-1));
  expect(added).toHaveLength(5);
  expect(new Set(added).size).toBe(1);
});

test("[games/the-game-s-page#fewer-than-three-people]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await open(page, `/games/${await gameOf(accountId, { people: ["Juan"] })}`, "Navidad en familia");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 2 personas");
  await expect(page.getByText("Hacen falta al menos 3 para jugar.")).toBeVisible();
});

test("[games/the-game-s-page#enough-people]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await open(page, `/games/${await gameOf(accountId, { people: ["Juan", "Vale"] })}`, "Navidad en familia");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 3 personas");
  await expect(page.getByText("Hacen falta")).toHaveCount(0);
});

test("[games/the-game-s-page#reopen-a-game]", async ({ page, browser, baseURL }) => {
  const email = freshEmail("reopen-game");
  await typeCode(page, await askForCode(page, email));
  await expect(page).toHaveURL(/\/games$/);
  await fillNewGame(page, { from: "15.000", to: "25.000" });
  await page.getByRole("button", { name: "Crear juego" }).click();
  await page.getByRole("link", { name: "Agregar personas" }).click();
  await page.getByLabel("Nombres").fill("Vale, Juan");
  await add(page);
  await expect(names(page)).toHaveText(["Ana (vos)", "Vale", "Juan"]);
  await page.goto("/account");
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(page.getByRole("link", { name: "Ingresar" })).toBeVisible();
  await moveTimeBack(email, 61);

  const second = await browser.newContext({ baseURL, extraHTTPHeaders: { "X-Real-IP": "10.252.0.3" } });
  const other = await second.newPage();
  await other.waitForTimeout(1100);
  await typeCode(other, await askForCode(other, email));
  await other.getByRole("link", { name: /^Navidad en familia/ }).click();
  await expect(heading(other)).toHaveText("Navidad en familia");
  await expect(other.getByText(`Entrega: ${inWords(inDays(30))}`)).toBeVisible();
  await expect(other.getByText("Presupuesto: de $ 15.000 a $ 25.000")).toBeVisible();
  await expect(names(other)).toHaveText(["Ana (vos)", "Vale", "Juan"]);
  await second.close();
});

test("[games/only-the-organizer-can-open-a-game#signed-out-device-sends-a-change] adding people", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await writeList(page, id, "Juan");
  await signOutElsewhere(accountId);
  await add(page);
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(await storedNames(id)).toEqual(["Ana"]);
});

test("a notice in the address is ignored unless it holds two counts", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  for (const query of ["added=0", "added=-1", "added=51", "added=1e1", "added=<b>1</b>", "added=2&skipped=x", "added=1&added=2", "skipped=1"]) {
    await open(page, `/games/${id}?${query}`, "Navidad en familia");
    await expect(page.getByRole("status"), query).toHaveCount(0);
  }
  await open(page, `/games/${id}?added=2&skipped=1`, "Navidad en familia");
  await expect(page.getByRole("status")).toHaveText("Agregamos a 2 personas. Salteamos 1 nombre repetido.");
});
