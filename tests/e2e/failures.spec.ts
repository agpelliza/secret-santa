import { expect, test } from "../support/test";
import { askForCode, db, emailKey, freshEmail, signedInDevice, wrongCode } from "../support/e2e";

test("[accounts/failures-on-the-app-s-side#pressing-twice]", async ({ page }) => {
  const email = freshEmail("twice");
  const code = await askForCode(page, email);
  // Slow the check down, so the second tap lands while the first is running.
  await page.route("**/sign-in", async (route) => {
    if (route.request().method() === "POST") await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await page.getByLabel("Código de 6 números").fill(wrongCode(code));
  const enter = page.getByRole("button", { name: /Entrar|Revisando…/ });
  await enter.click();
  await expect(enter).toHaveText("Revisando…");
  await expect(enter).toHaveAttribute("aria-busy", "true");
  await enter.click({ force: true });
  await expect(page.getByText("Ese código no es correcto. Te quedan 4 intentos.")).toBeVisible();
  await page.waitForTimeout(1500);
  const [row] = await db()`select tries_used from app.codes where email_key = ${emailKey(email)}::bytea`;
  expect(row?.tries_used).toBe(1);
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
});

test("[accounts/failures-on-the-app-s-side#failure-while-opening-a-page]", async ({ page, context, baseURL }) => {
  await signedInDevice(context, undefined, baseURL);
  await db()`revoke execute on function app.session_account(bytea) from app`;
  try {
    await page.goto("/games");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Algo salió mal");
    await expect(page.getByText("Probá de nuevo en unos minutos.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();
  } finally {
    await db()`grant execute on function app.session_account(bytea) to app`;
  }
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
});
