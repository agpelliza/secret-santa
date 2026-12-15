import { expect, test } from "@playwright/test";
import { askForCode, freshAddress, freshEmail, typeCode, wrongCode } from "../support/e2e";

test.beforeEach(async ({ context }) => {
  await context.setExtraHTTPHeaders({ "X-Real-IP": freshAddress() });
});

test("[accounts/sign-in-with-the-code#correct-code]", async ({ page, context }) => {
  const code = await askForCode(page, freshEmail("correct"));
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mis juegos");
  const cookies = await context.cookies();
  expect(cookies.find((c) => c.name === "__Host-session")).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });
  expect(cookies.find((c) => c.name === "__Host-sign-in")).toBeUndefined();
});

test("[accounts/sign-in-with-the-code#wrong-code]", async ({ page, context }) => {
  const code = await askForCode(page, freshEmail("wrong"));
  await typeCode(page, wrongCode(code));
  await expect(page.getByText("Ese código no es correcto. Te quedan 4 intentos.")).toBeVisible();
  await expect(page.getByLabel("Código de 6 números")).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/sign-in$/);
  expect((await context.cookies()).find((c) => c.name === "__Host-session")).toBeUndefined();
});

test("[accounts/sign-in-with-the-code#last-try-left]", async ({ page }) => {
  const code = await askForCode(page, freshEmail("last-try"));
  for (let i = 0; i < 4; i++) await typeCode(page, wrongCode(code, i));
  await expect(page.getByText("Ese código no es correcto. Te queda 1 intento.")).toBeVisible();
});

const usedUp = "Probaste demasiadas veces con este código. Pedí uno nuevo.";

test("[accounts/sign-in-with-the-code#fifth-wrong-try]", async ({ page, context }) => {
  const code = await askForCode(page, freshEmail("fifth"));
  for (let i = 0; i < 5; i++) await typeCode(page, wrongCode(code, i));
  await expect(page.getByText(usedUp)).toBeVisible();
  expect((await context.cookies()).find((c) => c.name === "__Host-session")).toBeUndefined();
});

test("[accounts/sign-in-with-the-code#too-many-wrong-tries]", async ({ page, context }) => {
  const code = await askForCode(page, freshEmail("too-many"));
  for (let i = 0; i < 5; i++) await typeCode(page, wrongCode(code, i));
  await typeCode(page, code);
  await expect(page.getByText(usedUp)).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in/);
  expect((await context.cookies()).find((c) => c.name === "__Host-session")).toBeUndefined();
});
