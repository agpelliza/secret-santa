import { expect, test } from "../support/test";
import { inSpanish } from "../support/accessible";
import { signedInDevice } from "../support/e2e";
import { expectError, gameOf, heading, somePeople } from "../support/games";

const LONG = "Maximiliano Bartolomé Fernández Etchever";

test("the create form is accessible, with and without errors", async ({ page, context }) => {
  await signedInDevice(context);
  await page.goto("/games/new");
  await inSpanish(page, "Nuevo juego");
  await page.getByLabel("Desde").fill("nada");
  await page.getByRole("button", { name: "Crear juego" }).click();
  await expectError(page, "Hasta", "Escribí un monto en pesos, sin centavos.");
  await inSpanish(page, "Nuevo juego");
});

test("a game's page, its forms and My games are accessible", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { min: 100, people: ["Juan", LONG] });
  await page.goto(`/games/${id}?added=2`);
  await inSpanish(page, "Navidad en familia");
  await page.goto(`/games/${id}/edit`);
  await inSpanish(page, "Editar el juego");
  await page.goto(`/games/${id}/people/new`);
  await page.getByLabel("Nombres").fill("Vale");
  await expect(page.getByRole("status")).toHaveText("Vamos a agregar a 1 persona: Vale.");
  await inSpanish(page, "Agregar personas");
  await page.getByLabel("Nombres").fill("");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expectError(page, "Nombres", "Escribí al menos un nombre.");
  await inSpanish(page, "Agregar personas");
  await page.goto("/games");
  await inSpanish(page, "Mis juegos");
});

test("nothing overflows a small phone, and every target is at least 44 pixels", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { name: "W".repeat(60), organizer: "M".repeat(40), min: 99_999_998, max: 99_999_999, people: [LONG, "W".repeat(40), ...somePeople(47)] });
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/games", "/games/new", `/games/${id}`, `/games/${id}/edit`, `/games/${id}/people/new`]) {
    await page.goto(path);
    await expect(heading(page)).toBeVisible();
    const problems = await page.evaluate(() => {
      const found = document.documentElement.scrollWidth > innerWidth ? ["the page scrolls sideways"] : [];
      for (const target of document.querySelectorAll("main a, main button, header a, header button, input:not([type=hidden], [type=checkbox]), textarea, .check")) {
        const { width, height } = target.getBoundingClientRect();
        if (width < 43.5 || height < 43.5) found.push(`${target.textContent || target.getAttribute("aria-label")}: ${width} × ${height}`);
      }
      return found;
    });
    expect(problems, path).toEqual([]);
  }
});

test("focus moves to the new page's heading", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await page.goto("/games");
  await page.getByRole("link", { name: /^Navidad/ }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(heading(page)).toBeFocused();
  await page.getByRole("link", { name: "Agregar personas" }).click();
  await expect(heading(page)).toHaveText("Agregar personas");
  await expect(heading(page)).toBeFocused();
  await page.getByLabel("Nombres").fill("Juan");
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(page).toHaveURL(new RegExp(`${id}\\?added=1$`));
  await expect(heading(page)).toBeFocused();
});
