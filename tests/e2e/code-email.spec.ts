import { expect, test } from "@playwright/test";
import { codeIn, freshAddress, freshEmail, nextMail } from "../support/e2e";

test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ "X-Real-IP": freshAddress() });
});

async function askForCode(page: import("@playwright/test").Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escribí el código que te mandamos");
  return nextMail(email);
}

test("[accounts/ask-for-a-sign-in-code#code-email-content]", async ({ page }) => {
  const mail = await askForCode(page, freshEmail("content"));
  const code = codeIn(mail);
  expect(code).toMatch(/^\d{6}$/);
  expect(mail.From.Name).toBe("Amigo invisible");
  expect(mail.Subject).toBe(`Tu código para entrar: ${code}`);
  expect(mail.Text).toContain(code!);
  expect(mail.Text).toContain("Vence en 10 minutos.");
  expect(mail.Text).toContain("Si no pediste este código, ignorá este email");
  expect(mail.HTML).not.toMatch(/<a\b|href=/i);
  expect(mail.Text).not.toMatch(/https?:\/\//);
});

test("[localization/spanish-argentina#emails-in-spanish]", async ({ page }) => {
  const mail = await askForCode(page, freshEmail("spanish"));
  expect(mail.Subject.startsWith("Tu código para entrar: ")).toBe(true);
  expect(mail.Text).toContain("Vence en 10 minutos.");
});

test("an address Supabase rejects gets the incomplete-email message", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(`ana-${Date.now()}@ejemplo..com`);
  await page.getByRole("button", { name: "Mandame el código" }).click();
  await expect(page.getByText("Escribí un email completo, como ana@ejemplo.com.")).toBeVisible();
});
