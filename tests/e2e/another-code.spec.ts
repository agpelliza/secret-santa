import { expect, test } from "@playwright/test";
import { askForCode, codeIn, freshAddress, freshEmail, mailsTo, moveTimeBack, nextMail, typeCode, wrongCode } from "../support/e2e";

test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ "X-Real-IP": freshAddress() });
});

async function askForAnother(page: import("@playwright/test").Page, email: string) {
  // The app's own wait is moved past in the database; local Supabase also refuses a
  // second code for one email within 1 second (its max_frequency), so wait that out.
  await moveTimeBack(email, 61);
  await page.waitForTimeout(1100);
  const before = (await mailsTo(email)).length;
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText("Te mandamos otro código. Usá el último que te llegue.")).toBeVisible();
  return codeIn(await nextMail(email, before))!;
}

test("[accounts/ask-for-a-sign-in-code#ask-for-another-code]", async ({ page }) => {
  const email = freshEmail("another");
  const first = await askForCode(page, email);
  const second = await askForAnother(page, email);
  expect(second).toMatch(/^\d{6}$/);

  await typeCode(page, first);
  await expect(page.getByText(/^Ese código no es correcto\./)).toBeVisible();
  await typeCode(page, second);
  await expect(page).toHaveURL(/\/games$/);
});

test("[accounts/ask-for-a-sign-in-code#new-code-new-tries]", async ({ page }) => {
  const email = freshEmail("new-tries");
  const first = await askForCode(page, email);
  for (let i = 0; i < 3; i++) await typeCode(page, wrongCode(first, i));
  await expect(page.getByText("Ese código no es correcto. Te quedan 2 intentos.")).toBeVisible();
  const second = await askForAnother(page, email);
  await typeCode(page, wrongCode(second));
  await expect(page.getByText("Ese código no es correcto. Te quedan 4 intentos.")).toBeVisible();
});

for (const way of ["Usar otro email", "Volver"] as const) {
  test(`[accounts/ask-for-a-sign-in-code#change-the-email] with ${way}`, async ({ page }) => {
    const email = freshEmail("change");
    await askForCode(page, email);
    await page.getByRole("button", { name: way }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
    await expect(page.getByLabel("Email")).toHaveValue(email);
    await expect(page.getByLabel("Email")).toBeEditable();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
    await expect(page.getByLabel("Email")).toHaveValue(email);
  });
}
