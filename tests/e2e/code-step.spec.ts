import { expect, test } from "../support/test";
import { askForCode, codeIn, db, dropCookie, freshAddress, freshEmail, mailsTo, moveTimeBack, nextMail, signedInDevice, networkKey, typeCode, wrongCode } from "../support/e2e";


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

test("[accounts/ask-for-a-sign-in-code#another-device-asked-later]", async ({ page, browser, address }) => {
  const email = freshEmail("two-devices");
  const first = await askForCode(page, email);
  await moveTimeBack(email, 61);

  const other = await browser.newContext({ extraHTTPHeaders: { "X-Real-IP": freshAddress() } });
  const second = await other.newPage();
  await second.waitForTimeout(1100);
  const code = await askForCode(second, email);
  expect(code).not.toBe(first);

  const failedChecks = async () =>
    (await db()`select count(*)::int as n from app.code_events where kind = 'failed_check' and network_key = ${networkKey(address)}::bytea`)[0]!.n as number;
  const before = await failedChecks();
  await typeCode(page, code);
  await expect(page.getByText(late)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  // The attempt still counts toward the first device's network's 30 failed checks.
  expect(await failedChecks()).toBe(before + 1);

  await typeCode(second, wrongCode(code));
  await expect(second.getByText("Ese código no es correcto. Te quedan 4 intentos.")).toBeVisible();
  await typeCode(second, code);
  await expect(second).toHaveURL(/\/games$/);
  await other.close();
});

test("[accounts/ask-for-a-sign-in-code#another-device-asked-later] asking for another on the first device", async ({ page, browser }) => {
  const email = freshEmail("two-devices-again");
  await askForCode(page, email);
  await moveTimeBack(email, 61);
  const other = await browser.newContext({ extraHTTPHeaders: { "X-Real-IP": freshAddress() } });
  const second = await other.newPage();
  await second.waitForTimeout(1100);
  await askForCode(second, email);
  await moveTimeBack(email, 61);
  const before = (await mailsTo(email)).length;

  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText(late)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  expect((await mailsTo(email)).length).toBe(before);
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

test("[accounts/ask-for-a-sign-in-code#empty-after-signing-out]", async ({ page }) => {
  await typeCode(page, await askForCode(page, freshEmail("empty-after")));
  await expect(page).toHaveURL(/\/games$/);
  await page.goto("/account");
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
  await expect(page.getByLabel("Email")).toHaveValue("");
});

test("[accounts/ask-for-a-sign-in-code#empty-after-signing-out] with an earlier sign-in left on the device", async ({ page, context, baseURL }) => {
  await askForCode(page, freshEmail("left-over"));
  // Signed in some other way meanwhile (as on another tab), with the sign-in cookie still set.
  await signedInDevice(context, freshEmail("signed-in"), baseURL);
  await page.goto("/account");
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Ingresar" }).click();
  await expect(page.getByLabel("Email")).toHaveValue("");
});
