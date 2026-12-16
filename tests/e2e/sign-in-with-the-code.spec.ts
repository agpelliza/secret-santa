import { expect, test } from "../support/test";
import { askForCode, db, freshEmail, moveTimeBack, typeCode, wrongCode } from "../support/e2e";


test("[accounts/sign-in-with-the-code#correct-code]", async ({ page, context }) => {
  const email = freshEmail("correct");
  const code = await askForCode(page, email);
  await typeCode(page, code);
  await expect(page).toHaveURL(/\/games$/);
  // Auth's own session for the sign-in is gone: the app's device session replaces it.
  const [auth] = await db()`select (select count(*) from auth.sessions s join auth.users u on u.id = s.user_id where u.email = ${email})::int as n`;
  expect(auth!.n).toBe(0);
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

test("[accounts/sign-in-with-the-code#code-pasted-with-spaces]", async ({ page }) => {
  const code = await askForCode(page, freshEmail("spaces"));
  await typeCode(page, ` ${code.slice(0, 3)} ${code.slice(3)} `);
  await expect(page).toHaveURL(/\/games$/);
});

test("[accounts/sign-in-with-the-code#not-six-digits]", async ({ page }) => {
  const code = await askForCode(page, freshEmail("five"));
  await typeCode(page, "12345");
  await expect(page.getByText("El código tiene 6 números.")).toBeVisible();
  await typeCode(page, wrongCode(code));
  await expect(page.getByText("Ese código no es correcto. Te quedan 4 intentos.")).toBeVisible();
});

test("[accounts/sign-in-with-the-code#expired-code]", async ({ page, context }) => {
  const email = freshEmail("expired");
  const code = await askForCode(page, email);
  await moveTimeBack(email, 10 * 60 + 1);
  await typeCode(page, code);
  await expect(page.getByText("Este código venció. Pedí uno nuevo.")).toBeVisible();
  expect((await context.cookies()).find((c) => c.name === "__Host-session")).toBeUndefined();
});
