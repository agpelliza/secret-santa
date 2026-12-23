// The screens of data-retention: accessible, at 320 px wide, with every target large enough (task 4.5).
import { expect, test } from "../support/test";
import { good } from "../support/accessible";
import { signedInDevice } from "../support/e2e";
import { deletion, expectError, gameOf, inDays, KEEP } from "../support/games";
import { confirm, DELETED, DRAW_TOO, NOT_THERE, openDelete, SURE } from "../support/deleting";
import { drawn } from "../support/draw";
import { anasGame, calling, DEAD, join, OOPS, otherDevice, without } from "../support/links";

const LONG = "M".repeat(60);

test("choosing how long to keep a game, with and without a problem", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await page.goto("/games/new");
  await good(page, "Nuevo juego");
  await page.getByLabel(KEEP).evaluate((field: HTMLSelectElement) => field.removeAttribute("name"));
  await page.getByRole("button", { name: "Crear juego" }).click();
  await expectError(page, KEEP, "Elegí cuánto guardarlo.");
  await good(page, "Nuevo juego");
  await page.goto(`/games/${await gameOf(accountId, { date: inDays(-61) })}/edit`);
  await good(page, "Editar el juego");
  await page.getByLabel(KEEP).selectOption("1");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expectError(page, KEEP, "Con ese tiempo se borraría enseguida. Elegí más tiempo, o borralo ahora.");
  await good(page, "Editar el juego");
});

test("deleting a game, before and after the draw, when it fails, and My games afterwards", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await openDelete(page, await gameOf(accountId, { name: LONG }));
  await good(page, SURE);
  const { id } = await anasGame(accountId, { name: LONG });
  await drawn(id, { Ana: "Juan", Juan: "Vale", Vale: "Ana" });
  await openDelete(page, id);
  await expect(page.getByText(DRAW_TOO)).toBeVisible();
  await good(page, SURE);
  await without(calling("session_account(bytea)"), async () => {
    await confirm(page);
    await expect(page.locator("main").getByRole("alert")).toHaveText(OOPS);
  });
  await good(page, SURE);
  await confirm(page);
  await expect(page.getByRole("status")).toHaveText(DELETED);
  await good(page, "Mis juegos");
  await page.goto("/games?gone");
  await expect(page.locator("main").getByRole("alert")).toHaveText(NOT_THERE);
  await good(page, "Mis juegos");
});

test("where the date is shown, My account, and a link that doesn't work", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  for (const [path, title] of [["/games", "Mis juegos"], [`/games/${id}`, "Navidad en familia"], ["/account", "Mi cuenta"]] as const) {
    await page.goto(path);
    if (path !== "/account") await expect(page.getByText(deletion(inDays(30), 12))).toBeVisible();
    await good(page, title);
  }
  const juans = await otherDevice(browser);
  await join(juans.page, juan.path);
  await expect(juans.page.getByText(deletion(inDays(30), 12))).toBeVisible();
  await good(juans.page, "Navidad en familia");
  await juans.page.goto("/join/inventado");
  await good(juans.page, DEAD);
  await juans.context.close();
});
