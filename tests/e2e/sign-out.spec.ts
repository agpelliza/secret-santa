import { createHash } from "node:crypto";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, freshEmail, SESSION_COOKIE, signedInDevice } from "../support/e2e";

const hashOf = (secret: string) => createHash("sha256").update(secret).digest();
const sessionWorks = async (secret: string) =>
  (await db()`select 1 from app.sessions where secret_hash = ${hashOf(secret)}::bytea`).length === 1;
const hasCookie = async (context: BrowserContext) => (await context.cookies()).some((c) => c.name === SESSION_COOKIE);

/** The same account signed in on this page's device and on a second one. */
async function twoDevices(context: BrowserContext, browser: Browser, baseURL: string) {
  const email = freshEmail("two");
  const here = await signedInDevice(context, email, baseURL);
  const otherContext = await browser.newContext({ baseURL });
  const there = await signedInDevice(otherContext, email, baseURL);
  return { here, there, other: await otherContext.newPage(), otherContext };
}

const signOutEverywhere = async (page: Page) => {
  await page.goto("/account");
  await page.getByRole("button", { name: "Cerrar sesión en todos los dispositivos" }).click();
  const dialog = page.getByRole("alertdialog", { name: "¿Cerrar sesión en todos tus dispositivos?" });
  await expect(dialog).toBeVisible();
  return dialog;
};

test("[accounts/sign-out#sign-out-of-this-device]", async ({ page, context, browser, baseURL }) => {
  const { here, there, other, otherContext } = await twoDevices(context, browser, baseURL!);
  await page.goto("/account");
  await expect(page.getByText(here.email, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar sesión", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Amigo invisible");
  expect(await hasCookie(context)).toBe(false);
  expect(await sessionWorks(here.secret)).toBe(false);

  expect(await sessionWorks(there.secret)).toBe(true);
  await other.goto("/games");
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
  await otherContext.close();
});

test("[accounts/sign-out#sign-out-of-every-device]", async ({ page, context, browser, baseURL }) => {
  const { here, there, other, otherContext } = await twoDevices(context, browser, baseURL!);
  const dialog = await signOutEverywhere(page);
  await dialog.getByRole("button", { name: "Cerrar en todos" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Amigo invisible");
  expect(await hasCookie(context)).toBe(false);
  expect(await sessionWorks(here.secret)).toBe(false);
  expect(await sessionWorks(there.secret)).toBe(false);
  await other.goto("/games");
  await expect(other).toHaveURL(/\/sign-in$/);
  await otherContext.close();
});

test("[accounts/sign-out#the-other-device-afterwards]", async ({ page, context, browser, baseURL }) => {
  const { other, otherContext } = await twoDevices(context, browser, baseURL!);
  const dialog = await signOutEverywhere(page);
  await dialog.getByRole("button", { name: "Cerrar en todos" }).click();
  await expect(page).toHaveURL(/\/$/);

  for (const path of ["/", "/sign-in", "/games"]) {
    // A redirect loop would make goto fail with too many redirects.
    await other.goto(path);
    await expect(other, path).toHaveURL(/\/sign-in$/);
    await expect(other.getByRole("heading", { level: 1 })).toHaveText("¿Cuál es tu email?");
    await other.reload();
    await expect(other, `${path}, reloaded`).toHaveURL(/\/sign-in$/);
  }
  expect(await hasCookie(otherContext)).toBe(false);
  await otherContext.close();
});

test("[accounts/sign-out#cancel-signing-out-everywhere]", async ({ page, context, browser, baseURL }) => {
  const { here, there, otherContext } = await twoDevices(context, browser, baseURL!);
  const dialog = await signOutEverywhere(page);
  await expect(dialog.getByRole("button", { name: "Cancelar" })).toBeFocused();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/account$/);
  expect(await sessionWorks(here.secret)).toBe(true);
  expect(await sessionWorks(there.secret)).toBe(true);
  expect(await hasCookie(context)).toBe(true);
  await otherContext.close();
});

test("[accounts/sign-out#signing-out-fails]", async ({ page, context, browser, baseURL }) => {
  const { here, there, other, otherContext } = await twoDevices(context, browser, baseURL!);
  const dialog = await signOutEverywhere(page);
  await db()`revoke delete on app.sessions from app`;
  try {
    await dialog.getByRole("button", { name: "Cerrar en todos" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("Algo salió mal. Probá de nuevo en unos minutos.");
  } finally {
    await db()`grant delete on app.sessions to app`;
  }
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi cuenta");
  expect(await hasCookie(context)).toBe(true);
  expect(await sessionWorks(here.secret)).toBe(true);
  expect(await sessionWorks(there.secret)).toBe(true);
  await other.goto("/games");
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
  await otherContext.close();
});
