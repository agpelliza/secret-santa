import { expect, test } from "../support/test";
import { signedInDevice } from "../support/e2e";
import { expectError, heading, open } from "../support/games";
import { anasGame, join, otherDevice } from "../support/links";
import { about, ABOUT, follow, homeOf, NOTHING, organizerOf, save, saved, typeAbout, written, wrote } from "../support/profiles";
import { account } from "../support/e2e";

const FAMILY = "👨‍👩‍👧";
const ENGLAND = "🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}";

test("[profiles/write-a-profile#write-it]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await follow(page, "Tu perfil");
  await expect(heading(page)).toHaveText("Tu perfil");
  await follow(page, "Escribir sobre vos");
  await expect(heading(page)).toHaveText("Sobre vos");
  await page.getByLabel(ABOUT).fill("Me gusta la jardinería.\nRemera talle M.");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  await expect(about(page)).toHaveText("Me gusta la jardinería.\nRemera talle M.", { useInnerText: true });
  expect((await written(juan.member)).about).toBe("Me gusta la jardinería.\nRemera talle M.");
  // One line is under the other.
  const { height } = (await about(page).boundingBox())!;
  expect(height).toBeGreaterThan(40);
  await expect(page.getByRole("link", { name: "Cambiar el texto" })).toBeVisible();
});

test("[profiles/write-a-profile#the-organizer-writes-theirs]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  await follow(page, "Tu perfil");
  await follow(page, "Escribir sobre vos");
  await page.getByLabel(ABOUT).fill("Junto imanes.");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  await expect(page).toHaveURL(new RegExp(`/games/${id}/profile`));
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await follow(his.page, /^Ana/);
  await expect(heading(his.page)).toHaveText("Ana");
  await expect(about(his.page)).toHaveText("Junto imanes.");
  await his.context.close();
});

test("[profiles/write-a-profile#change-it-and-clear-it]", async ({ page, browser }) => {
  const { juan, vale } = await anasGame(await account());
  await wrote(juan.member, { about: "Antes" });
  await join(page, juan.path);
  const hers = await otherDevice(browser);
  await join(hers.page, vale.path);
  await open(page, `${homeOf(juan)}/profile/about`, "Sobre vos");
  await expect(page.getByLabel(ABOUT)).toHaveValue("Antes");
  await page.getByLabel(ABOUT).fill("Después");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  await open(hers.page, `${homeOf(vale)}/people/${juan.member}`, "Juan");
  await expect(about(hers.page)).toHaveText("Después");
  await follow(page, "Cambiar el texto");
  await expect(page.getByLabel(ABOUT)).toHaveValue("Después");
  await page.getByLabel(ABOUT).fill("");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  await expect(page.getByRole("link", { name: "Escribir sobre vos" })).toBeVisible();
  await hers.page.reload();
  await expect(hers.page.getByText(NOTHING("Juan"))).toBeVisible();
  await hers.context.close();
});

test("[profiles/write-a-profile#cleaning-the-text]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await typeAbout(page, homeOf(juan), `Hola\n\n\n\n\nchau\u200b\t   \n${FAMILY}${ENGLAND}\n`);
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  expect((await written(juan.member)).about).toBe(`Hola\n\nchau\n${FAMILY}${ENGLAND}`);
});

test("[profiles/write-a-profile#text-too-long]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { about: "Antes" });
  await join(page, juan.path);
  const long = "ñ".repeat(1001);
  await typeAbout(page, homeOf(juan), long);
  await save(page);
  await expectError(page, ABOUT, "Escribí hasta 1.000 caracteres. Ahora hay 1.001.");
  await expect(page.getByLabel(ABOUT)).toHaveValue(long);
  await expect(page.getByLabel(ABOUT)).toBeFocused();
  expect((await written(juan.member)).about).toBe("Antes");
  // One character fewer fits.
  await page.getByLabel(ABOUT).fill(long.slice(1));
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  expect((await written(juan.member)).about).toBe(long.slice(1));
});

test("a text too large to send is stopped in the browser, with its length", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await typeAbout(page, homeOf(juan), "a".repeat(1_100_000));
  await save(page);
  await expectError(page, ABOUT, "Escribí hasta 1.000 caracteres. Ahora hay 1.100.000.");
  await page.getByLabel(ABOUT).fill("Hola");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
});

test("a text too large only with what a browser adds to its line breaks is stopped too", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  // Just under 1 MB as typed, and over it as sent, with two characters for each line break.
  const lines = `${"a".repeat(15)}\n`.repeat(62_000);
  await typeAbout(page, homeOf(juan), "");
  await page.getByLabel(ABOUT).evaluate((field, text) => { (field as HTMLTextAreaElement).value = text; }, lines);
  await save(page);
  await expectError(page, ABOUT, "Escribí hasta 1.000 caracteres. Ahora hay 992.000.");
});

test("saving a long text again gives its length again", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await typeAbout(page, homeOf(juan), "a".repeat(600_000));
  for (let tries = 0; tries < 2; tries++) {
    const answer = page.waitForResponse((response) => response.request().method() === "POST");
    await save(page);
    expect((await answer).status()).toBe(200);
    await expect(page.getByRole("button", { name: "Guardar" })).toBeEnabled();
    await expectError(page, ABOUT, "Escribí hasta 1.000 caracteres. Ahora hay 600.000.");
  }
});

test("[profiles/write-a-profile#who-will-read-it]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  for (const [path, title, field] of [["about", "Sobre vos", "textarea"], ["wishes/new", "Un deseo nuevo", "input:not([type=hidden])"]] as const) {
    await open(page, `${homeOf(juan)}/profile/${path}`, title);
    const warning = page.getByText("Lo ven todas las personas del juego.");
    await expect(warning).toBeVisible();
    expect((await warning.boundingBox())!.y).toBeLessThan((await page.locator(`main ${field}`).first().boundingBox())!.y);
  }
});

test("a profile's forms work before the page's scripts load", async ({ browser }) => {
  const { juan } = await anasGame(await account());
  const { context, page } = await otherDevice(browser, { javaScriptEnabled: false });
  await join(page, juan.path);
  const home = homeOf(juan);
  await typeAbout(page, home, "a".repeat(1001));
  await save(page);
  await expectError(page, ABOUT, "Escribí hasta 1.000 caracteres. Ahora hay 1.001.");
  await page.getByLabel(ABOUT).fill("Hola");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  await follow(page, "Agregar deseo");
  await page.getByLabel("¿Qué te gustaría?").fill("Un libro");
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await follow(page, "Editar Un libro");
  await page.getByRole("button", { name: "Borrar deseo" }).click();
  await saved(page, "Borramos el deseo.");
  expect(await written(juan.member)).toEqual({ about: "Hola", wishes: [] });
  await context.close();
});

test("the organizer's own profile is another one in each of their games", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const [first, second] = [await anasGame(accountId), await anasGame(accountId, { name: "Reyes" })];
  await typeAbout(page, `/games/${first.id}`, "En el primero");
  await save(page);
  await saved(page, "Guardamos tu perfil.");
  expect((await written(await organizerOf(first.id))).about).toBe("En el primero");
  expect((await written(await organizerOf(second.id))).about).toBeNull();
});
