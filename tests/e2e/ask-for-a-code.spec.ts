import { expect, test } from "@playwright/test";
import { codeIn, freshAddress, freshEmail, mailCount, nextMail } from "../support/e2e";

test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ "X-Real-IP": freshAddress() });
});

test("[accounts/ask-for-a-sign-in-code#valid-email]", async ({ page }) => {
  const email = freshEmail("valid");
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escribí el código que te mandamos");
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText(/Vence en 10 minutos/)).toBeVisible();
  expect(codeIn(await nextMail(email))).toMatch(/^\d{6}$/);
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
