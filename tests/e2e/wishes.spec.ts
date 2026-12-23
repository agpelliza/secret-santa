import { expect, test } from "../support/test";
import { account } from "../support/e2e";
import { expectError, heading, open } from "../support/games";
import { anasGame, join } from "../support/links";
import { DETAIL, follow, homeOf, save, saved, TITLE, typeWish, wish, wishes, written, wrote } from "../support/profiles";

const BOOK = { title: "Un libro de cocina", detail: "Hasta $ 20.000" };
const remove = (page: import("@playwright/test").Page) => page.getByRole("button", { name: "Borrar deseo" }).click({ timeout: 5000 });
const many = (count: number) => Array.from({ length: count }, (_, i) => ({ title: `Deseo ${i + 1}` }));

test("[profiles/add-wishes#add-a-wish]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { wishes: [{ title: "Medias" }] });
  await join(page, juan.path);
  await open(page, `${homeOf(juan)}/profile`, "Tu perfil");
  await follow(page, "Agregar deseo");
  await expect(heading(page)).toHaveText("Un deseo nuevo");
  await page.getByLabel(TITLE).fill(BOOK.title);
  await page.getByLabel(DETAIL).fill(BOOK.detail);
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await expect(wishes(page).locator("b")).toHaveText(["Medias", BOOK.title]);
  await expect(wish(page, BOOK.title)).toContainText(BOOK.detail);
});

test("[profiles/add-wishes#add-another-after-going-back]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await open(page, `${homeOf(juan)}/profile`, "Tu perfil");
  await follow(page, "Agregar deseo");
  await page.getByLabel(TITLE).fill("Un libro");
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await page.goBack();
  await expect(heading(page)).toHaveText("Un deseo nuevo");
  await page.getByLabel(TITLE).fill("Medias");
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await expect(wishes(page).locator("b")).toHaveText(["Un libro", "Medias"]);
});

test("[profiles/add-wishes#only-a-title]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await typeWish(page, homeOf(juan), "  Un   libro ");
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await expect(wishes(page).locator(".grow")).toHaveText(["Un libro"]);
  expect((await written(juan.member)).wishes).toEqual([{ title: "Un libro", detail: null }]);
});

test("[profiles/add-wishes#change-a-wish]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { wishes: [BOOK, { title: "Medias" }] });
  await join(page, juan.path);
  await open(page, `${homeOf(juan)}/profile`, "Tu perfil");
  await follow(page, `Editar ${BOOK.title}`);
  await expect(heading(page)).toHaveText("Cambiar deseo");
  await expect(page.getByLabel(TITLE)).toHaveValue(BOOK.title);
  await expect(page.getByLabel(DETAIL)).toHaveValue(BOOK.detail);
  await page.getByLabel(TITLE).fill("Un libro de plantas");
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await expect(wishes(page).locator("b")).toHaveText(["Un libro de plantas", "Medias"]);
});

test("[profiles/add-wishes#delete-a-wish]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { wishes: [BOOK, { title: "Medias" }] });
  await join(page, juan.path);
  await open(page, `${homeOf(juan)}/profile`, "Tu perfil");
  await follow(page, `Editar ${BOOK.title}`);
  await remove(page);
  await saved(page, "Borramos el deseo.");
  await expect(wishes(page).locator("b")).toHaveText(["Medias"]);
});

test("[profiles/add-wishes#wish-without-a-title]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await typeWish(page, homeOf(juan), "  \u200d \u200d ", "Azul");
  await save(page);
  await expectError(page, TITLE, "Escribí qué te gustaría.");
  await expect(page.getByLabel(TITLE)).toBeFocused();
  await expect(page.getByLabel(DETAIL)).toHaveValue("Azul");
  expect((await written(juan.member)).wishes).toEqual([]);
});

test("[profiles/add-wishes#wish-too-long]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  const [title, detail] = ["M".repeat(81), "🎁".repeat(301)];
  await typeWish(page, homeOf(juan), title, detail);
  await save(page);
  await expectError(page, TITLE, "Usá hasta 80 caracteres.");
  await expectError(page, DETAIL, "Usá hasta 300 caracteres.");
  await expect(page.getByLabel(TITLE)).toHaveValue(title);
  await expect(page.getByLabel(DETAIL)).toHaveValue(detail);
  expect((await written(juan.member)).wishes).toEqual([]);
});

test("[profiles/add-wishes#too-many-wishes]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { wishes: many(19) });
  await join(page, juan.path);
  await open(page, `${homeOf(juan)}/profile`, "Tu perfil");
  await expect(page.getByRole("link", { name: "Agregar deseo" })).toBeVisible();
  await typeWish(page, homeOf(juan), BOOK.title, BOOK.detail);
  await wrote(juan.member, { wishes: [{ title: "Deseo 20" }] });
  await save(page);
  await expect(page.locator("main").getByRole("alert")).toHaveText("Podés tener hasta 20 deseos. Borrá uno para agregar otro.");
  await expect(page.getByLabel(TITLE)).toHaveValue(BOOK.title);
  await expect(page.getByLabel(DETAIL)).toHaveValue(BOOK.detail);
  await open(page, `${homeOf(juan)}/profile`, "Tu perfil");
  await expect(wishes(page)).toHaveCount(20);
  await expect(page.getByRole("link", { name: "Agregar deseo" })).toHaveCount(0);
  await expect(page.getByText("Llegaste a los 20 deseos. Borrá uno para agregar otro.")).toBeVisible();
});

test("[profiles/add-wishes#deleted-in-another-tab]", async ({ page, context }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { wishes: [BOOK, { title: "Medias" }] });
  await join(page, juan.path);
  const second = await context.newPage();
  for (const tab of [page, second]) {
    await open(tab, `${homeOf(juan)}/profile`, "Tu perfil");
    await follow(tab, `Editar ${BOOK.title}`);
    await expect(heading(tab)).toHaveText("Cambiar deseo");
  }
  await remove(second);
  await saved(second, "Borramos el deseo.");
  await page.getByLabel(TITLE).fill("Un libro de plantas");
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await expect(wishes(page).locator("b")).toHaveText(["Medias", "Un libro de plantas"]);
});

test("[profiles/add-wishes#open-a-deleted-wish]", async ({ page, context }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { wishes: [BOOK, { title: "Medias" }] });
  await join(page, juan.path);
  const second = await context.newPage();
  for (const tab of [page, second]) await open(tab, `${homeOf(juan)}/profile`, "Tu perfil");
  await follow(second, `Editar ${BOOK.title}`);
  await remove(second);
  await saved(second, "Borramos el deseo.");
  await follow(page, `Editar ${BOOK.title}`);
  await expect(wishes(page).locator("b")).toHaveText(["Medias"]);
  await expect(heading(page)).toHaveText("Tu perfil");
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
});

test("[profiles/add-wishes#deleted-twice]", async ({ page, context }) => {
  const { juan } = await anasGame(await account());
  await wrote(juan.member, { wishes: [BOOK] });
  await join(page, juan.path);
  const second = await context.newPage();
  for (const tab of [page, second]) {
    await open(tab, `${homeOf(juan)}/profile`, "Tu perfil");
    await follow(tab, `Editar ${BOOK.title}`);
    await expect(heading(tab)).toHaveText("Cambiar deseo");
  }
  for (const tab of [page, second]) {
    await remove(tab);
    await saved(tab, "Borramos el deseo.");
    await expect(wishes(tab)).toHaveCount(0);
  }
});
