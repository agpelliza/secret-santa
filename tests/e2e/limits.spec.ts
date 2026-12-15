import { expect, test } from "@playwright/test";
import { askForCode, freshAddress, freshEmail, mailCount, mailsTo, pastRequests, typeCode } from "../support/e2e";

let address: string;
test.beforeEach(async ({ context }) => {
  address = freshAddress();
  await context.setExtraHTTPHeaders({ "X-Real-IP": address });
});

async function askOnEmailStep(page: import("@playwright/test").Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();
}

test("[accounts/limits-on-sign-in-codes#too-soon-for-another-code]", async ({ page }) => {
  const email = freshEmail("too-soon");
  await askForCode(page, email);
  const before = (await mailsTo(email)).length;
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText("Esperá un minuto para pedir otro código.")).toBeVisible();
  expect((await mailsTo(email)).length).toBe(before);
});

test("[accounts/limits-on-sign-in-codes#too-many-codes-for-one-email]", async ({ page }) => {
  const email = freshEmail("five-an-hour");
  await pastRequests([600, 1200, 1800, 2400, 3000].map((secondsAgo) => ({ kind: "sent" as const, email, secondsAgo })));
  const before = await mailCount();
  await askOnEmailStep(page, email);
  await expect(page.getByText("Ya pediste varios códigos. Probá de nuevo en una hora.")).toBeVisible();
  expect(await mailCount()).toBe(before);
});

test("[accounts/ask-for-a-sign-in-code#another-code-refused]", async ({ page }) => {
  const email = freshEmail("refused");
  const code = await askForCode(page, email);
  await typeCode(page, code === "000000" ? "111111" : "000000");
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
  await expect(page.getByText("Esperá un minuto para pedir otro código.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Escribí el código que te mandamos");
  await typeCode(page, code === "000000" ? "222222" : "999999");
  await expect(page.getByText("Ese código no es correcto. Te quedan 3 intentos.")).toBeVisible();
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
});
