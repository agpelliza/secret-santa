import { expect, test } from "../support/test";
import { signedInDevice } from "../support/e2e";
import { expectError, heading, open, people, removeSomeone } from "../support/games";
import { openSuggestions, pairs, pick, SEPARATE, setPlays, storedPairs, suggest, suggested, takeBack } from "../support/exclusions";
import { gameOf } from "../support/games";
import { follow, save } from "../support/profiles";

const TAKEN = "Quitamos la sugerencia. Si alguien ya guardó su elección, no cambia.";
const GONE = "Una de esas personas ya no juega.";

test("[exclusions/suggest-who-to-separate#suggest-a-couple]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale", "Pedro"] });
  await open(page, `/games/${id}`, "Navidad en familia");
  await follow(page, SEPARATE);
  await expect(heading(page)).toHaveText(SEPARATE);
  await expect(page.getByLabel("Una persona").locator("option")).toHaveText(["Elegí a alguien", "Ana (vos)", "Juan", "Vale", "Pedro"]);
  await pick(page, "Juan", "Vale");
  await suggest(page);
  await expect(page.getByRole("status")).toHaveText("Listo, sugeriste separar a Juan y Vale.");
  await expect(pairs(page)).toHaveText(["Juan y Vale"]);
  // Ready for the next one.
  await expect(page.getByLabel("Una persona")).toHaveValue("");
  await expect(page.getByLabel("La otra")).toHaveValue("");
  await page.reload();
  await expect(pairs(page)).toHaveText(["Juan y Vale"]);
});

test("[exclusions/suggest-who-to-separate#suggest-yourself]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Inés"] });
  await openSuggestions(page, id);
  await pick(page, "Ana (vos)", "Inés");
  await suggest(page);
  await expect(page.getByRole("status")).toHaveText("Listo, sugeriste separar a Ana (vos) e Inés.");
  await expect(pairs(page)).toHaveText(["Ana (vos) e Inés"]);
});

test("[exclusions/suggest-who-to-separate#names-that-take-e]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Íñigo", "Hilda", "Hierro"] });
  await openSuggestions(page, id);
  for (const [i, name] of ["Íñigo", "Hilda", "Hierro"].entries()) {
    await pick(page, "Juan", name);
    await suggest(page);
    await expect(pairs(page)).toHaveCount(i + 1);
  }
  await expect(pairs(page)).toHaveText(["Juan e Íñigo", "Juan e Hilda", "Juan y Hierro"]);
});

test("[exclusions/suggest-who-to-separate#separated-from-everyone]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await openSuggestions(page, id);
  await pick(page, "Juan", "Vale");
  await suggest(page);
  await expect(pairs(page)).toHaveCount(1);
  await pick(page, "Ana (vos)", "Juan");
  await suggest(page);
  await expect(pairs(page)).toHaveText(["Juan y Vale", "Ana (vos) y Juan"]);
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
});

test("[exclusions/suggest-who-to-separate#take-a-suggestion-back]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale", "Pedro"] });
  await suggested(id, "Juan", "Vale");
  await suggested(id, "Vale", "Pedro");
  await openSuggestions(page, id);
  await takeBack(page, "Juan y Vale");
  await expect(page.getByRole("status")).toHaveText(TAKEN);
  await expect(pairs(page)).toHaveText(["Vale y Pedro"]);
  await expect(page.getByRole("heading", { name: "Tus sugerencias" })).toBeFocused();
  await takeBack(page, "Vale y Pedro");
  await expect(pairs(page)).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(TAKEN);
  await expect(heading(page)).toBeFocused();
  expect(await storedPairs(id)).toEqual([]);
});

test("[exclusions/suggest-who-to-separate#taken-back-in-another-tab]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await suggested(id, "Juan", "Vale");
  const second = await context.newPage();
  for (const tab of [page, second]) await openSuggestions(tab, id);
  for (const tab of [page, second]) {
    await takeBack(tab, "Juan y Vale");
    await expect(pairs(tab)).toHaveCount(0);
    await expect(tab.locator("main").getByRole("alert")).toHaveCount(0);
  }
});

test("[exclusions/suggest-who-to-separate#what-the-page-explains-to-the-organizer]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await openSuggestions(page, await gameOf(accountId, { people: ["Juan"] }));
  await expect(page.getByText("Sirve, por ejemplo, para una pareja. Las dos personas ven tu sugerencia y la pueden quitar. Lo que elige cada una no lo ve nadie, tampoco vos.")).toBeVisible();
});

test("[exclusions/suggest-who-to-separate#the-same-person-twice-or-nobody]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await openSuggestions(page, id);
  const [one, other] = [page.getByLabel("Una persona"), page.getByLabel("La otra")];
  await pick(page, "Juan", "Juan");
  await suggest(page);
  await expectError(page, "Una persona", "Elegí dos personas distintas.");
  await expect(one).toBeFocused();
  for (const field of [one, other]) await expect(field.locator("option:checked")).toHaveText("Juan");
  await one.selectOption("");
  await suggest(page);
  await expectError(page, "Una persona", "Elegí a las dos personas.");
  await expect(one).toHaveValue("");
  await expect(other.locator("option:checked")).toHaveText("Juan");
  await expect(page.getByText("Elegí dos personas distintas.")).toHaveCount(0);
  expect(await storedPairs(id)).toEqual([]);
});

test("[exclusions/suggest-who-to-separate#already-suggested]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await suggested(id, "Juan", "Vale");
  await openSuggestions(page, id);
  await pick(page, "Vale", "Juan");
  await suggest(page);
  await expect(page.getByRole("status")).toHaveText("Ya habías sugerido separar a Vale y Juan.");
  await expect(pairs(page)).toHaveText(["Juan y Vale"]);
});

test("[exclusions/suggest-who-to-separate#not-enough-people]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  for (const id of [await gameOf(accountId), await gameOf(accountId, { plays: false, people: ["Juan"] })]) {
    await openSuggestions(page, id);
    await expect(page.getByText("Primero agregá personas al juego.")).toBeVisible();
    await expect(page.locator("main select, main button")).toHaveCount(0);
  }
});

test("[exclusions/suggest-who-to-separate#someone-left-meanwhile]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale", "Pedro"] });
  const second = await context.newPage();
  await openSuggestions(second, id);
  await pick(second, "Juan", "Vale");
  await open(page, `/games/${id}`, "Navidad en familia");
  await removeSomeone(page, "Juan");
  await expect(people(page)).toHaveCount(3);
  await suggest(second);
  await expect(second.locator("main").getByRole("alert")).toHaveText(GONE);
  await expect(second.getByLabel("Una persona").locator("option")).toHaveText(["Elegí a alguien", "Ana (vos)", "Vale", "Pedro"]);
  await expect(second.getByLabel("La otra").locator("option:checked")).toHaveText("Vale");
  await pick(second, "Ana (vos)", "Vale");
  await open(page, `/games/${id}/edit`, "Editar el juego");
  await page.getByText("Yo también participo").click();
  await save(page);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await suggest(second);
  await expect(second.getByLabel("Una persona").locator("option")).toHaveText(["Elegí a alguien", "Vale", "Pedro"]);
  await expect(second.locator("main").getByRole("alert")).toHaveText(GONE);
  expect(await storedPairs(id)).toEqual([]);
  await setPlays(id, true);
  await second.reload();
  await expect(pairs(second)).toHaveCount(0);
});

test("[exclusions/suggest-who-to-separate#someone-left-meanwhile] leaving fewer than two", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Vale"] });
  await openSuggestions(page, id);
  await pick(page, "Ana (vos)", "Vale");
  await setPlays(id, false);
  await suggest(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText(GONE);
  await expect(page.getByText("Primero agregá personas al juego.")).toBeVisible();
  await expect(page.locator("main select, main button")).toHaveCount(0);
  await expect(heading(page)).toBeFocused();
  expect(await storedPairs(id)).toEqual([]);
});

test("suggesting works before the page's scripts load", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await openSuggestions(page, id);
  await pick(page, "Juan", "Juan");
  await suggest(page);
  await expectError(page, "Una persona", "Elegí dos personas distintas.");
  await expect(page.getByLabel("La otra").locator("option:checked")).toHaveText("Juan");
  await pick(page, "Juan", "Vale");
  await suggest(page);
  await expect(page.getByRole("status")).toHaveText("Listo, sugeriste separar a Juan y Vale.");
  await expect(page.getByLabel("Una persona")).toHaveValue("");
  await takeBack(page, "Juan y Vale");
  await expect(page.getByRole("status")).toHaveText(TAKEN);
  await expect(pairs(page)).toHaveCount(0);
  await context.close();
});
