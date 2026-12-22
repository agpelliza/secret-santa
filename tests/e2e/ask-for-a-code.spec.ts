import { expect, test } from "../support/test";
import { codeIn, freshEmail, mailCount, nextMail } from "../support/e2e";


test("[accounts/ask-for-a-sign-in-code#valid-email]", async ({ page, context }) => {
  const email = freshEmail("valid");
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escribí el código que te mandamos");
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText(/Vence en 10 minutos/)).toBeVisible();
  expect(codeIn(await nextMail(email))).toMatch(/^\d{6}$/);
  // The sign-in cookie, which holds the email and the step, is kept for an hour.
  const signIn = (await context.cookies()).find((c) => c.name === "__Host-sign-in");
  expect(Math.abs(signIn!.expires - (Date.now() / 1000 + 3600))).toBeLessThan(60);
});

test("[accounts/ask-for-a-sign-in-code#incomplete-email]", async ({ page }) => {
  const before = await mailCount();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("ana@");
  await page.getByRole("button", { name: "Mandame el código" }).click();

  const field = page.getByLabel("Email");
  await expect(page.getByText("Escribí un email completo, como ana@ejemplo.com.")).toBeVisible();
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription("Escribí un email completo, como ana@ejemplo.com.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  expect(await mailCount()).toBe(before);
});
