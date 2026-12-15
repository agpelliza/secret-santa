import { expect, test } from "@playwright/test";
import { askForCode, codeIn, dropCookie, freshAddress, freshEmail, mailsTo, moveTimeBack, nextMail, typeCode, wrongCode } from "../support/e2e";

test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ "X-Real-IP": freshAddress() });
});

const late = "Pasó mucho tiempo. Escribí tu email de nuevo.";

test("[accounts/ask-for-a-sign-in-code#code-step-after-15-minutes] typing a code", async ({ page }) => {
  const email = freshEmail("late-type");
  const code = await askForCode(page, email);
  await moveTimeBack(email, 15 * 60 + 1);
  await typeCode(page, code);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  await expect(page.getByText(late)).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);
});

test("[accounts/ask-for-a-sign-in-code#code-step-after-15-minutes] asking for another", async ({ page }) => {
  const email = freshEmail("late-another");
  await askForCode(page, email);
  await moveTimeBack(email, 15 * 60 + 1);
  const before = (await mailsTo(email)).length;
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText(late)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  expect((await mailsTo(email)).length).toBe(before);
});

test("[accounts/ask-for-a-sign-in-code#code-step-after-15-minutes] without the sign-in cookie", async ({ page, context }) => {
  const email = freshEmail("late-cookie");
  const code = await askForCode(page, email);
  await dropCookie(context, "__Host-sign-in");
  await typeCode(page, code);
  await expect(page.getByText(late)).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("");
});

test("[accounts/ask-for-a-sign-in-code#another-device-asked-later]", async ({ page, browser }) => {
  const email = freshEmail("two-devices");
  const first = await askForCode(page, email);
  await moveTimeBack(email, 61);

  const other = await browser.newContext({ extraHTTPHeaders: { "X-Real-IP": freshAddress() } });
  const second = await other.newPage();
  await second.waitForTimeout(1100);
  const code = await askForCode(second, email);
  expect(code).not.toBe(first);

  await typeCode(page, code);
  await expect(page.getByText(late)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");

  await typeCode(second, wrongCode(code));
  await expect(second.getByText("Ese código no es correcto. Te quedan 4 intentos.")).toBeVisible();
  await typeCode(second, code);
  await expect(second).toHaveURL(/\/games$/);
  await other.close();
});

test("[accounts/ask-for-a-sign-in-code#another-code-restarts-the-15-minutes]", async ({ page }) => {
  const email = freshEmail("restart");
  await askForCode(page, email);
  await moveTimeBack(email, 14 * 60);
  const before = (await mailsTo(email)).length;
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText("Te mandamos otro código. Usá el último que te llegue.")).toBeVisible();
  const code = codeIn(await nextMail(email, before))!;
  await moveTimeBack(email, 3 * 60);
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
});

test("[accounts/ask-for-a-sign-in-code#reopen-the-code-step]", async ({ page }) => {
  const email = freshEmail("reopen");
  await askForCode(page, email);
  await moveTimeBack(email, 5 * 60);
  await page.goto("/");
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escribí el código que te mandamos");
  await expect(page.getByText(email)).toBeVisible();
});
