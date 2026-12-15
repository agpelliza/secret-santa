import { expect, test } from "@playwright/test";
import { signedInDevice } from "../support/e2e";

test("[accounts/home-page#signed-out-visitor]", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Amigo invisible");
  await expect(page.getByText("Organizá tu amigo invisible sin papelitos.")).toBeVisible();
  await page.getByRole("link", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("[accounts/home-page#signed-in-visitor]", async ({ page, context, baseURL }) => {
  await signedInDevice(context, undefined, baseURL);
  await page.goto("/");
  await expect(page).toHaveURL(/\/games$/);
});
