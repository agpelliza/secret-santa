import { expect, test } from "../support/test";
import { account, db } from "../support/e2e";
import { heading, inDays, inWords, people } from "../support/games";
import { anasGame, join } from "../support/links";

test("[personal-links/the-participant-s-page#what-a-participant-sees]", async ({ page }) => {
  const { juan } = await anasGame(await account(), { min: 15_000, max: 25_000 });
  await join(page, juan.path);
  await page.reload();
  await expect(page.getByText(`Entrega: ${inWords(inDays(30))}`)).toBeVisible();
  await expect(page.getByText("Presupuesto: de $ 15.000 a $ 25.000")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 3 personas");
  await expect(people(page).locator("b")).toHaveText(["Ana", "Juan (vos)", "Vale"]);
  await expect(people(page).first()).toContainText("Organiza");
  await expect(people(page).first()).not.toContainText("no juega");
  await expect(page.getByText("Falta que se haga el sorteo.")).toBeVisible();
  await expect(page.getByText("Lo hace Ana. Volvé a abrir tu link para ver si ya está.")).toBeVisible();
});

test("a participant sees that the organizer doesn't play", async ({ page }) => {
  const { juan } = await anasGame(await account(), { plays: false });
  await join(page, juan.path);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 2 personas");
  await expect(people(page).first()).toContainText("Organiza, no juega");
});

test("[personal-links/the-participant-s-page#who-has-joined-stays-private]", async ({ page }) => {
  const { id, juan, vale } = await anasGame(await account());
  await join(page, juan.path);
  const path = new URL(page.url()).pathname;
  // What the server sends is the same whether or not Vale has joined, but for what Next changes by itself.
  const sent = async () => {
    const html = await (await page.goto(path))!.text();
    for (const secret of [vale.id, juan.id, id, juan.path.slice("/join/".length)]) expect(html, secret).not.toContain(secret);
    expect(html).not.toMatch(/(used|sent)[\\"]*:[\\"]*(true|false)/);
    return (await page.locator("body").innerText()).trim();
  };
  const before = await sent();
  await db()`update app.links set sent = true, device_hash = '\\x01' where id = ${vale.id}::uuid`;
  expect(await sent()).toBe(before);
  for (const name of ["Mandar link", "Agregar personas", "Editar"]) await expect(page.getByText(name)).toHaveCount(0);
});

test("[personal-links/the-participant-s-page#the-game-changed]", async ({ page }) => {
  const { id, juan } = await anasGame(await account());
  await join(page, juan.path);
  await db()`update app.games set delivery_date = ${inDays(40)} where id = ${id}::uuid`;
  await db()`insert into app.members (game_id, name) values (${id}::uuid, 'Pedro')`;
  await page.goto(juan.path);
  await expect(heading(page)).toHaveText("Navidad en familia");
  await expect(page.getByText(`Entrega: ${inWords(inDays(40))}`)).toBeVisible();
  await expect(people(page).locator("b")).toHaveText(["Ana", "Juan (vos)", "Vale", "Pedro"]);
});
