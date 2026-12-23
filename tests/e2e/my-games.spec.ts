import { expect, test } from "../support/test";
import { signedInDevice } from "../support/e2e";
import { deletion, fillNewGame, gameOf, heading, inDays, inWords, open } from "../support/games";

test("[accounts/my-games#no-games]", async ({ page, context, baseURL }) => {
  const { email } = await signedInDevice(context, undefined, baseURL);
  await page.goto("/games");
  await expect(heading(page)).toHaveText("Mis juegos");
  await expect(page.getByText("Todavía no tenés juegos.")).toBeVisible();
  await page.getByRole("link", { name: "Mi cuenta" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(heading(page)).toHaveText("Mi cuenta");
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Volver" }).click();
  await page.getByRole("link", { name: "Crear un juego" }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText("Nuevo juego");
});

test("[accounts/my-games#games-in-order]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await gameOf(accountId, { name: "La semana pasada", date: inDays(-7) });
  await gameOf(accountId, { name: "Hace un mes", date: inDays(-30) });
  await gameOf(accountId, { name: "El mes que viene", date: inDays(30) });
  await gameOf(accountId, { name: "Mañana", date: inDays(1) });
  const today = await gameOf(accountId, { name: "Hoy", date: inDays(0) });
  await page.goto("/games");
  const line = (name: string, days: number) => `${name}OrganizásEntrega: ${inWords(inDays(days))}${deletion(inDays(days), 12)}`;
  await expect(page.getByRole("listitem")).toHaveText([
    line("Hoy", 0), line("Mañana", 1), line("El mes que viene", 30), line("La semana pasada", -7), line("Hace un mes", -30),
  ]);
  await expect(page.getByText("Todavía no tenés juegos.")).toHaveCount(0);
  await page.getByRole("link", { name: /^Hoy/ }).click();
  await expect(page).toHaveURL(new RegExp(`/games/${today}$`));
  await expect(heading(page)).toHaveText("Hoy");
});

test("[accounts/my-games#games-on-the-same-day]", async ({ page, context }) => {
  await signedInDevice(context);
  for (const name of ["Primero", "Segundo"]) {
    await fillNewGame(page, { name });
    await page.getByRole("button", { name: "Crear juego" }).click();
    await expect(heading(page)).toHaveText(name);
  }
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(page.getByRole("listitem")).toHaveText([/^Segundo/, /^Primero/]);
});

test("[accounts/my-games#only-my-games]", async ({ page, context, browser, baseURL }) => {
  const { accountId } = await signedInDevice(context);
  await gameOf(accountId, { name: "Ajeno" });
  await page.goto("/games");
  await expect(page.getByRole("listitem")).toHaveText([/^Ajeno/]);
  const stranger = await browser.newContext({ baseURL });
  await signedInDevice(stranger);
  const other = await stranger.newPage();
  await open(other, "/games", "Mis juegos");
  await expect(other.getByText("Todavía no tenés juegos.")).toBeVisible();
  await expect(other.getByText("Ajeno")).toHaveCount(0);
  await stranger.close();
});
