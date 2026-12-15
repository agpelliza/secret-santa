// What people see when Supabase or the app's database fails, on the step they asked from.
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { askForCode, codeIn, db, nextMail, freshEmail, moveTimeBack, SESSION_COOKIE, typeCode, withService } from "../support/e2e";

const emailStep = "¿Cuál es tu email?";
const codeStep = "Escribí el código que te mandamos";
const cantSend = "No pudimos mandar el código. Probá de nuevo en unos minutos.";
const failed = "Algo salió mal. Probá de nuevo en unos minutos.";

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const shown = (page: Page, text: string) => expect(page.getByRole("main").getByText(text)).toBeVisible();

async function askOnEmailStep(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Mandame el código" }).click();
}
async function askForAnother(page: Page, email: string) {
  await moveTimeBack(email, 61);
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Mandame otro código" }).click();
}
/** Runs fn with `app` unable to run one database function, as if the database failed there. */
async function withoutFunction<T>(signature: string, fn: () => Promise<T>): Promise<T> {
  await db().unsafe(`revoke execute on function app.${signature} from app`);
  try {
    return await fn();
  } finally {
    await db().unsafe(`grant execute on function app.${signature} to app`);
  }
}

test("[accounts/limits-on-sign-in-codes#email-can-t-be-sent] on the email step", async ({ page }) => {
  const email = freshEmail("no-mail");
  await withService("inbucket", "stopped", () => askOnEmailStep(page, email).then(() => shown(page, cantSend)));
  await expect(heading(page)).toHaveText(emailStep);
  await expect(page.getByLabel("Email")).toHaveValue(email);
});

test("[accounts/ask-for-a-sign-in-code#another-code-can-t-be-sent]", async ({ page }) => {
  const email = freshEmail("no-mail-again");
  const code = await askForCode(page, email);
  await withService("inbucket", "stopped", () => askForAnother(page, email).then(() => shown(page, cantSend)));
  await expect(heading(page)).toHaveText(codeStep);
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
});

test("[accounts/limits-on-sign-in-codes#sending-takes-too-long] from the email step", async ({ page }) => {
  test.setTimeout(60_000);
  const email = freshEmail("slow-first");
  await askForCode(page, email); // so the Auth user exists, and only sending waits
  await page.getByRole("button", { name: "Usar otro email" }).click();
  await moveTimeBack(email, 61);
  await page.waitForTimeout(1100);
  await withService("auth", "paused", async () => {
    await page.getByRole("button", { name: "Mandame el código" }).click();
    await expect(page).toHaveURL(/\/sign-in\?unsure$/, { timeout: 20_000 });
  });
  await expect(heading(page)).toHaveText(codeStep);
  await shown(page, "No sabemos si el código salió. Si no te llega en unos minutos, pedí otro.");
});

test("[accounts/limits-on-sign-in-codes#sending-takes-too-long] asking for another", async ({ page }) => {
  test.setTimeout(60_000);
  const email = freshEmail("slow-another");
  await askForCode(page, email);
  await withService("auth", "paused", async () => {
    await askForAnother(page, email);
    await expect(page.getByRole("main").getByText("No sabemos si el código salió.", { exact: false })).toBeVisible({ timeout: 20_000 });
  });
  await expect(heading(page)).toHaveText(codeStep);
});

test("[accounts/sign-in-with-the-code#code-can-t-be-checked]", async ({ page }) => {
  test.setTimeout(60_000);
  const email = freshEmail("no-check");
  const code = await askForCode(page, email);
  await withService("auth", "stopped", async () => {
    await typeCode(page, code);
    await shown(page, "No pudimos revisar el código. Probá de nuevo en unos minutos.");
  });
  await expect(heading(page)).toHaveText(codeStep);
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
});

test("[accounts/failures-on-the-app-s-side#failure-while-asking-for-a-code] on both steps", async ({ page }) => {
  const email = freshEmail("db-ask");
  await withoutFunction("begin_code(bytea, bytea, boolean, uuid)", async () => {
    await askOnEmailStep(page, email);
    await shown(page, failed);
    await expect(heading(page)).toHaveText(emailStep);
  });
  await askOnEmailStep(page, email);
  await expect(heading(page)).toHaveText(codeStep);
  await withoutFunction("begin_code(bytea, bytea, boolean, uuid)", async () => {
    await askForAnother(page, email);
    await shown(page, failed);
  });
  await expect(heading(page)).toHaveText(codeStep);
});

test("[accounts/failures-on-the-app-s-side#failure-while-checking-a-code]", async ({ page }) => {
  const email = freshEmail("db-check");
  const code = await askForCode(page, email);
  await withoutFunction("take_try(bytea, bytea, bytea)", async () => {
    await typeCode(page, code);
    await shown(page, failed);
  });
  await expect(heading(page)).toHaveText(codeStep);
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
});

test("[accounts/failures-on-the-app-s-side#failure-after-the-code-was-accepted]", async ({ page, context }) => {
  const email = freshEmail("db-accepted");
  const code = await askForCode(page, email);
  await withoutFunction("start_session(uuid, bytea)", async () => {
    await typeCode(page, code);
    await shown(page, "Algo salió mal. Pedí un código nuevo.");
  });
  await expect(heading(page)).toHaveText(codeStep);
  expect((await context.cookies()).some((c) => c.name === SESSION_COOKIE)).toBe(false);
  // As the message says: another code, from the same code step.
  await askForAnother(page, email);
  await expect(heading(page)).toHaveText(codeStep);
  await typeCode(page, codeIn(await nextMail(email, 1))!);
  await expect(page).toHaveURL(/\/games$/);
});
