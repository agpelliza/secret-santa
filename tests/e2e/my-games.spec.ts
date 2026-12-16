import { expect, test } from "../support/test";
import { signedInDevice } from "../support/e2e";

test("[accounts/my-games#no-games]", async ({ page, context, baseURL }) => {
  const { email } = await signedInDevice(context, undefined, baseURL);
  await page.goto("/games");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
  await expect(page.getByText("Todavía no tenés juegos.")).toBeVisible();
  await page.getByRole("link", { name: "Mi cuenta" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mi cuenta");
  await expect(page.getByText(email, { exact: true })).toBeVisible();
});
