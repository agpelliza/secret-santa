import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { askForCode, db, freshEmail, signedInDevice } from "../support/e2e";

/** No WCAG 2.2 A or AA violations, nor best-practice ones. */
async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

async function inSpanish(page: Page, heading: string) {
  await expect(page.locator("html")).toHaveAttribute("lang", "es-AR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  // After a server action's redirect, Next.js streams the new page's <title> in just after
  // its content; the page must get one, and axe then checks the page whole.
  await expect(page).toHaveTitle(/\S/);
  await accessible(page);
}

test("[localization/spanish-argentina#pages-declare-spanish] the home page", async ({ page }) => {
  await page.goto("/");
  await inSpanish(page, "Amigo invisible");
});

test("[localization/spanish-argentina#pages-declare-spanish] the email step, with and without an error", async ({ page }) => {
  await page.goto("/sign-in");
  await inSpanish(page, "¿Cuál es tu email?");
  await page.getByLabel("Email").fill("ana@");
  await page.getByRole("button", { name: "Mandame el código" }).click();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await inSpanish(page, "¿Cuál es tu email?");
});

test("[localization/spanish-argentina#pages-declare-spanish] the code step, with and without an error", async ({ page }) => {
  await askForCode(page, freshEmail("lang"));
  await inSpanish(page, "Escribí el código que te mandamos");
  await page.getByLabel("Código de 6 números").fill("12");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("El código tiene 6 números.")).toBeVisible();
  await inSpanish(page, "Escribí el código que te mandamos");
});

test("[localization/spanish-argentina#pages-declare-spanish] My games and My account, with the dialog open", async ({ page, context, baseURL }) => {
  await signedInDevice(context, undefined, baseURL);
  await page.goto("/games");
  await inSpanish(page, "Mis juegos");
  await page.goto("/account");
  await inSpanish(page, "Mi cuenta");
  await page.getByRole("button", { name: "Cerrar sesión en todos los dispositivos" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await accessible(page);
});

test("[localization/spanish-argentina#pages-declare-spanish] the error page", async ({ page, context, baseURL }) => {
  await signedInDevice(context, undefined, baseURL);
  await db()`revoke execute on function app.session_account(bytea) from app`;
  try {
    await page.goto("/games");
    await inSpanish(page, "Algo salió mal");
  } finally {
    await db()`grant execute on function app.session_account(bytea) to app`;
  }
});

test("[localization/spanish-argentina#page-not-found-in-spanish]", async ({ page }) => {
  const response = await page.goto("/no-existe");
  expect(response?.status()).toBe(404);
  await inSpanish(page, "No encontramos esta página");
  await page.getByRole("link", { name: "Ir al inicio" }).click();
  await expect(page).toHaveURL(/\/$/);
});
