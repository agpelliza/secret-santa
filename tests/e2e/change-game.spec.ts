import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { aim, expectError, gameOf, heading, inDays, inWords, lastDay, open, options, people, removeSomeone as remove, signOutElsewhere, storedGames, storedNames, today } from "../support/games";
import { linkOf } from "../support/links";
import { written, wrote } from "../support/profiles";

const names = (page: Page) => people(page).locator("b");
const newLink = (page: Page) => page.getByRole("dialog").getByRole("button", { name: "Hacer un link nuevo" }).click();
const sendLink = (page: Page, name: string) => page.getByRole("button", { name: `Mandar link a ${name}` }).click({ timeout: 5000 });
const save = (page: Page) => page.getByRole("button", { name: "Guardar" }).click();

async function edit(page: Page, id: string, title = "Navidad en familia") {
  await open(page, `/games/${id}`, title);
  await page.getByRole("link", { name: "Editar" }).click({ timeout: 5000 });
  await expect(heading(page)).toHaveText("Editar el juego");
}

test("[participants/remove-a-person#remove-someone]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  const juan = await linkOf(id, "Juan");
  await wrote(juan.member, { about: "Me gusta leer", wishes: [{ title: "Un libro", detail: "Usado" }] });
  await open(page, `/games/${id}?added=2`, "Navidad en familia");
  await expect(page.getByRole("status")).toHaveText("Agregamos a 2 personas.");
  await options(page, "Juan");
  await expect(page.getByRole("dialog")).toContainText("Se borran su nombre, su perfil y sus deseos, y su link deja de funcionar.");
  await page.getByRole("dialog").getByRole("button", { name: "Quitar del juego" }).click();
  // The new notice takes the place of the old one.
  await expect(page.getByRole("status")).toHaveText("Quitamos a Juan.");
  await expect(names(page)).toHaveText(["Ana (vos)", "Vale"]);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 2 personas");
  await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
  expect(await db()`select 1 from app.members where game_id = ${id}::uuid and name = 'Juan'`).toHaveLength(0);
  expect(await written(juan.member)).toEqual({ about: null, wishes: [] });
  await remove(page, "Vale");
  await expect(page.getByRole("status")).toHaveText("Quitamos a Vale.");
  await expect(names(page)).toHaveText(["Ana (vos)"]);
});

test("[participants/remove-a-person#organizer-can-t-be-removed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(page.getByRole("button", { name: /^Opciones/ })).toHaveCount(1);
  const [ana] = await db()`select id from app.members where game_id = ${id}::uuid and organizer`;
  await options(page, "Juan");
  await aim(page, "person", ana!.id as string);
  await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), page.getByRole("dialog").getByRole("button", { name: "Quitar del juego" }).click()]);
  await expect(names(page)).toHaveText(["Ana (vos)", "Juan"]);
  expect(await storedNames(id)).toEqual(["Ana", "Juan"]);
});

test("[participants/remove-a-person#already-removed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  const second = await context.newPage();
  await open(second, `/games/${id}`, "Navidad en familia");
  await open(page, `/games/${id}`, "Navidad en familia");
  await remove(page, "Juan");
  await expect(names(page)).toHaveText(["Ana (vos)", "Vale"]);
  await remove(second, "Juan");
  await expect(names(second)).toHaveText(["Ana (vos)", "Vale"]);
  await expect(second.getByText("Algo salió mal")).toHaveCount(0);
  await expect(second.getByRole("status")).toHaveCount(0);
});

test("[games/edit-the-game-s-details#change-the-details]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { min: 1500, max: 25_000, people: ["Juan"] });
  await edit(page, id);
  await expect(page.getByLabel("Nombre del juego")).toHaveValue("Navidad en familia");
  await expect(page.getByLabel("Tu nombre")).toHaveValue("Ana");
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveValue(inDays(30));
  await expect(page.getByLabel("Desde")).toHaveValue("1.500");
  await expect(page.getByLabel("Hasta")).toHaveValue("25.000");
  await expect(page.getByLabel("Yo también participo")).toBeChecked();
  await page.getByLabel("Nombre del juego").fill("Reyes");
  await page.getByLabel("Tu nombre").fill("ANA");
  await page.getByLabel("Fecha de entrega de los regalos").fill(inDays(40));
  await page.getByLabel("Desde").fill("");
  await page.getByLabel("Hasta").fill("30000");
  await save(page);
  await expect(heading(page)).toHaveText("Reyes");
  await expect(page).toHaveURL(new RegExp(`/games/${id}$`));
  await expect(page.getByText(`Entrega: ${inWords(inDays(40))}`)).toBeVisible();
  await expect(page.getByText("Presupuesto: hasta $ 30.000")).toBeVisible();
  await expect(names(page)).toHaveText(["ANA (vos)", "Juan"]);
});

test("[games/edit-the-game-s-details#stop-playing]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan", "Vale"] });
  await edit(page, id);
  await page.getByText("Yo también participo").click();
  await save(page);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 2 personas");
  await expect(page.getByText("Hacen falta al menos 3 para jugar.")).toBeVisible();
  await expect(people(page).first()).toContainText("Organizás, no jugás");
  // And back in again, from a form that remembers it.
  await edit(page, id);
  await expect(page.getByLabel("Yo también participo")).not.toBeChecked();
  await page.getByText("Yo también participo").click();
  await save(page);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juegan 3 personas");
});

test("[games/edit-the-game-s-details#invalid-change]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await edit(page, id);
  await page.getByLabel("Nombre del juego").fill("");
  await page.getByLabel("Hasta").fill("30.000");
  await save(page);
  await expectError(page, "Nombre del juego", "Ponele un nombre al juego.");
  await expect(page.getByLabel("Hasta")).toHaveValue("30.000");
  expect(await storedGames(accountId)).toMatchObject([{ name: "Navidad en familia", max: null }]);
});

test("[games/edit-the-game-s-details#date-already-passed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { date: inDays(-1) });
  await edit(page, id);
  // The date picker offers the date the game had, too.
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveAttribute("min", inDays(-1));
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveAttribute("max", lastDay());
  await page.getByLabel("Nombre del juego").fill("Navidad pasada");
  await save(page);
  await expect(heading(page)).toHaveText("Navidad pasada");
  expect(await storedGames(accountId)).toMatchObject([{ name: "Navidad pasada", date: inDays(-1) }]);
  // Any other past date is still refused.
  await edit(page, id, "Navidad pasada");
  await page.getByLabel("Fecha de entrega de los regalos").fill(inDays(-2));
  await save(page);
  await expectError(page, "Fecha de entrega de los regalos", "Elegí una fecha entre hoy y dentro de un año.");
});

test("the date picker offers today to one year from today when editing", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await edit(page, await gameOf(accountId));
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveAttribute("min", today());
  await expect(page.getByLabel("Fecha de entrega de los regalos")).toHaveAttribute("max", lastDay());
});

test("[games/edit-the-game-s-details#leave-without-saving]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId);
  await edit(page, id);
  await page.getByLabel("Nombre del juego").fill("Otro nombre");
  await page.getByRole("link", { name: "Volver" }).click();
  await expect(heading(page)).toHaveText("Navidad en familia");
  expect(await storedGames(accountId)).toMatchObject([{ name: "Navidad en familia" }]);
});

test("[participants/no-repeated-names#organizer-takes-a-used-name]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  await edit(page, id);
  await page.getByLabel("Nombre del juego").fill("Otro nombre");
  await page.getByLabel("Tu nombre").fill("juan");
  await save(page);
  await expectError(page, "Tu nombre", "Ya hay alguien con ese nombre. Agregale el apellido o un apodo.");
  // Together with whatever else is wrong.
  await page.getByLabel("Nombre del juego").fill("");
  await save(page);
  await expectError(page, "Nombre del juego", "Ponele un nombre al juego.");
  await expectError(page, "Tu nombre", "Ya hay alguien con ese nombre. Agregale el apellido o un apodo.");
  expect(await storedNames(id)).toEqual(["Ana", "Juan"]);
  expect(await storedGames(accountId)).toMatchObject([{ name: "Navidad en familia" }]);
});

test("[games/only-the-organizer-can-open-a-game#changing-someone-else-s-game]", async ({ page, context, browser, baseURL }) => {
  const victim = await browser.newContext({ baseURL });
  const { accountId: theirs } = await signedInDevice(victim);
  const target = await gameOf(theirs, { name: "Ajeno", organizer: "Otra", people: ["Juan"] });
  const [juan] = await db()`select id from app.members where game_id = ${target}::uuid and name = 'Juan'`;
  const { accountId } = await signedInDevice(context);
  const mine = await gameOf(accountId, { people: ["Vale"] });
  const [vale] = await db()`select id from app.members where game_id = ${mine}::uuid and name = 'Vale'`;
  const [valesLink] = await db()`select id from app.links where member_id = ${vale!.id}::uuid`;
  const link = async () => (await db()`select id, sent from app.links where member_id = ${juan!.id}::uuid`)[0];
  const linkBefore = await link();

  for (const id of [target, randomUUID(), "no-es-un-id"]) {
    await edit(page, mine);
    await page.getByLabel("Nombre del juego").fill("Robado");
    await aim(page, "game", id);
    await save(page);
    await expect(heading(page), `editing ${id}`).toHaveText("No encontramos esta página");

    await open(page, `/games/${mine}/people/new`, "Agregar personas");
    await page.getByLabel("Nombres").fill("Intruso");
    await aim(page, "game", id);
    await page.getByRole("button", { name: "Agregar" }).click();
    await expect(heading(page), `adding to ${id}`).toHaveText("No encontramos esta página");

    await open(page, `/games/${mine}`, "Navidad en familia");
    await options(page, "Vale");
    await aim(page, "game", id);
    await aim(page, "person", juan!.id as string);
    await page.getByRole("dialog").getByRole("button", { name: "Quitar del juego" }).click();
    await expect(heading(page), `removing from ${id}`).toHaveText("No encontramos esta página");

    await open(page, `/games/${mine}`, "Navidad en familia");
    await options(page, "Vale");
    await aim(page, "game", id);
    await aim(page, "person", juan!.id as string);
    await aim(page, "link", linkBefore!.id as string);
    await newLink(page);
    await expect(heading(page), `a new link in ${id}`).toHaveText("No encontramos esta página");

    await open(page, `/games/${mine}`, "Navidad en familia");
    await aim(page, "game", id);
    await aim(page, "person", juan!.id as string);
    await aim(page, "link", linkBefore!.id as string);
    await sendLink(page, "Vale");
    await expect(heading(page), `marking a link as sent in ${id}`).toHaveText("No encontramos esta página");
  }

  // Someone else's person, named with a game of one's own: nothing happens to them.
  for (const person of [juan!.id as string, "no-es-un-id"]) {
    await open(page, `/games/${mine}`, "Navidad en familia");
    for (const change of [
      () => remove(page, "Vale"),
      async () => { await options(page, "Vale"); await newLink(page); },
      () => sendLink(page, "Vale"),
    ]) {
      await open(page, `/games/${mine}`, "Navidad en familia");
      await page.route("**/games/**", (route) => {
        const body = route.request().postData();
        return route.request().method() === "POST" && body ? route.continue({ postData: body.replaceAll(vale!.id as string, person).replaceAll(valesLink!.id as string, linkBefore!.id as string) }) : route.continue();
      });
      await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), change()]);
      await page.unroute("**/games/**");
      await expect(names(page)).toHaveText(["Ana (vos)", "Vale"]);
    }
  }
  expect(await link()).toEqual(linkBefore);
  expect(await storedNames(target)).toEqual(["Otra", "Juan"]);
  expect(await storedGames(theirs)).toMatchObject([{ name: "Ajeno" }]);
  expect(await storedNames(mine)).toEqual(["Ana", "Vale"]);
  await victim.close();
});

test("[games/only-the-organizer-can-open-a-game#signed-out-device-sends-a-change] editing", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await edit(page, await gameOf(accountId));
  await page.getByLabel("Nombre del juego").fill("Otro nombre");
  await signOutElsewhere(accountId);
  await save(page);
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(await storedGames(accountId)).toMatchObject([{ name: "Navidad en familia" }]);
});

for (const [what, change] of [
  ["making a new link", async (page: Page) => { await options(page, "Juan"); await newLink(page); }],
  ["marking a link as sent", (page: Page) => sendLink(page, "Juan")],
] as const) {
  test(`[games/only-the-organizer-can-open-a-game#signed-out-device-sends-a-change] ${what}`, async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    const id = await gameOf(accountId, { people: ["Juan"] });
    const links = () => db()`select l.id, l.sent from app.links l join app.members m on m.id = l.member_id where m.game_id = ${id}::uuid`;
    await open(page, `/games/${id}`, "Navidad en familia");
    await expect(page.getByRole("button", { name: "Opciones de Juan" })).toBeVisible();
    const before = [...(await links())];
    await signOutElsewhere(accountId);
    await change(page);
    await expect(page).toHaveURL(/\/sign-in$/);
    expect([...(await links())]).toEqual(before);
  });
}

test("[games/only-the-organizer-can-open-a-game#signed-out-device-sends-a-change] removing", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  await open(page, `/games/${id}`, "Navidad en familia");
  await signOutElsewhere(accountId);
  await remove(page, "Juan");
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(await storedNames(id)).toEqual(["Ana", "Juan"]);
});
