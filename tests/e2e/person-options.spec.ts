import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { db, signedInDevice } from "../support/e2e";
import { heading, open, options, people, removeSomeone, storedNames } from "../support/games";
import { anasGame, DEAD, join, linkOf, OOPS, otherDevice, replaceLink, without } from "../support/links";

const row = (page: Page, name: string) => people(page).filter({ has: page.locator("b", { hasText: new RegExp(`^${name}$`) }) });
const newLink = (page: Page) => page.getByRole("dialog").getByRole("button", { name: "Hacer un link nuevo" });
const dialog = (page: Page) => page.getByRole("dialog");
const markSent = (linkId: string) => db()`update app.links set sent = true where id = ${linkId}::uuid`;

test("[personal-links/a-new-link-replaces-the-old-one#making-a-new-link]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId, { people: ["Juan", "Vale", "Pedro"] });
  const before = await linkOf(id, "Pedro");
  await db()`update app.links set sent = true, device_hash = '\\x01' where id = ${before.id}::uuid`;
  await open(page, `/games/${id}`, "Navidad en familia");
  await options(page, "Pedro");
  await expect(dialog(page)).toHaveAccessibleName("Pedro");
  await expect(dialog(page)).toContainText("Ya entró");
  await expect(dialog(page)).toContainText("El link de antes deja de funcionar, y el dispositivo que lo usó se desconecta.");
  await newLink(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(row(page, "Pedro")).toContainText("Falta mandarle el link");
  await expect(row(page, "Pedro").getByRole("status")).toHaveText("Hicimos un link nuevo para Pedro. Mandáselo.");
  await expect(page.getByRole("button", { name: "Mandar link a Pedro" })).toBeFocused();
  const after = await linkOf(id, "Pedro");
  expect(after).toMatchObject({ member: before.member, sent: false, used: false });
  expect(after.id).not.toBe(before.id);
  expect(await storedNames(id)).toEqual(["Ana", "Juan", "Vale", "Pedro"]);
});

test("[personal-links/a-new-link-replaces-the-old-one#somebody-else-used-the-link]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const stranger = await otherDevice(browser);
  await join(stranger.page, juan.path);
  await open(page, `/games/${id}`, "Navidad en familia");
  await options(page, "Juan");
  await newLink(page).click();
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  await stranger.page.reload();
  await expect(heading(stranger.page)).toHaveText(DEAD);
  const his = await otherDevice(browser);
  await join(his.page, (await linkOf(id, "Juan")).path);
  await Promise.all([stranger.context.close(), his.context.close()]);
});

test("[personal-links/a-new-link-replaces-the-old-one#sent-to-the-wrong-chat]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await markSent(juan.id);
  await open(page, `/games/${id}`, "Navidad en familia");
  await options(page, "Juan");
  await expect(dialog(page)).toContainText("El link de antes deja de funcionar.");
  await expect(dialog(page)).not.toContainText("se desconecta");
  await newLink(page).click();
  await expect(row(page, "Juan").getByRole("status")).toHaveText("Hicimos un link nuevo para Juan. Mandáselo.");
  const { context: other, page: phone } = await otherDevice(browser);
  await phone.goto(juan.path);
  await expect(heading(phone)).toHaveText(DEAD);
  await phone.goto((await linkOf(id, "Juan")).path);
  await expect(heading(phone)).toHaveText("¿Sos Juan?");
  await other.close();
});

test("[personal-links/a-new-link-replaces-the-old-one#a-link-never-marked-as-sent]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  await options(page, "Juan");
  await newLink(page).click();
  await expect(row(page, "Juan").getByRole("status")).toHaveText("Hicimos un link nuevo para Juan. Mandáselo.");
  const { context: other, page: phone } = await otherDevice(browser);
  await phone.goto(juan.path);
  await expect(heading(phone)).toHaveText(DEAD);
  await phone.goto((await linkOf(id, "Juan")).path);
  await expect(heading(phone)).toHaveText("¿Sos Juan?");
  await other.close();
});

test("[personal-links/a-new-link-replaces-the-old-one#the-person-joined-meanwhile]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  await options(page, "Juan");
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await newLink(page).click();
  await expect(row(page, "Juan")).toContainText("Ya entró");
  await expect(row(page, "Juan").getByRole("alert")).toHaveText("Juan entró mientras tanto. Si igual querés hacerle un link nuevo, volvé a abrir sus opciones.");
  await his.page.reload();
  await expect(heading(his.page)).toHaveText("Navidad en familia");
  // Asked again, knowing it, it is made.
  await options(page, "Juan");
  await newLink(page).click();
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  await his.page.reload();
  await expect(heading(his.page)).toHaveText(DEAD);
  await his.context.close();
});

test("[personal-links/a-new-link-replaces-the-old-one#already-replaced-or-removed]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  const second = await context.newPage();
  await open(second, `/games/${id}`, "Navidad en familia");
  await options(page, "Juan");
  await newLink(page).click();
  await expect(row(page, "Juan").getByRole("status")).toBeVisible();
  const made = await linkOf(id, "Juan");
  await removeSomeone(page, "Vale");
  await expect(people(page)).toHaveCount(2);
  await options(second, "Juan");
  await newLink(second).click();
  await expect(row(second, "Juan").getByRole("status")).toHaveText("Juan ya tiene un link más nuevo que el que veías.");
  expect((await linkOf(id, "Juan")).id).toBe(made.id);
  const third = await context.newPage();
  await db()`insert into app.members (game_id, name) values (${id}::uuid, 'Pedro')`;
  await db()`insert into app.links (member_id) select id from app.members where game_id = ${id}::uuid and name = 'Pedro'`;
  await open(third, `/games/${id}`, "Navidad en familia");
  await removeSomeone(page, "Juan");
  await expect(people(page)).toHaveCount(2);
  await db()`delete from app.members where game_id = ${id}::uuid and name = 'Pedro'`;
  await options(third, "Pedro");
  await newLink(third).click();
  await expect(people(third).locator("b")).toHaveText(["Ana (vos)"]);
  await expect(third.locator("main").getByRole("alert")).toHaveCount(0);
});

test("[personal-links/links-that-don-t-work#replaced-removed-or-made-up] replaced or removed", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan, vale } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  await options(page, "Juan");
  await newLink(page).click();
  await expect(row(page, "Juan").getByRole("status")).toBeVisible();
  await removeSomeone(page, "Vale");
  await expect(people(page)).toHaveCount(2);
  const { context: other, page: phone } = await otherDevice(browser);
  const answers: string[] = [];
  for (const path of [juan.path, vale.path, "/join/inventado"]) {
    const answer = await phone.goto(path);
    expect(answer!.status()).toBe(404);
    await expect(heading(phone)).toHaveText(DEAD);
    answers.push(await phone.locator("body").innerText());
    const html = await answer!.text();
    for (const name of ["Juan", "Vale", "Navidad"]) expect(html, name).not.toContain(name);
  }
  expect(new Set(answers).size).toBe(1);
  await other.close();
});

test("[personal-links/links-that-don-t-work#a-device-that-lost-its-access]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await open(page, `/games/${id}`, "Navidad en familia");
  await options(page, "Juan");
  await newLink(page).click();
  await expect(row(page, "Juan")).toContainText("Falta mandarle el link");
  const answer = await his.page.reload();
  await expect(heading(his.page)).toHaveText(DEAD);
  const html = await answer!.text();
  for (const name of ["Juan", "Ana", "Vale", "Navidad"]) expect(html, name).not.toContain(name);
  await his.context.close();
});

test("[participants/remove-a-person#change-of-mind]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  for (const leave of [() => dialog(page).getByRole("button", { name: "Cancelar" }).click(), () => page.keyboard.press("Escape")]) {
    await options(page, "Juan");
    await leave();
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Opciones de Juan" })).toBeFocused();
  }
  expect(await storedNames(id)).toEqual(["Ana", "Juan", "Vale"]);
});

test("[participants/remove-a-person#remove-someone-who-joined]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await open(page, `/games/${id}`, "Navidad en familia");
  await removeSomeone(page, "Juan");
  await expect(page.getByRole("status")).toHaveText("Quitamos a Juan.");
  await his.page.reload();
  await expect(heading(his.page)).toHaveText(DEAD);
  await his.page.goto(juan.path);
  await expect(heading(his.page)).toHaveText(DEAD);
  await his.context.close();
});

const linksDelete = { take: "revoke delete on app.links from app", back: "grant delete on app.links to app" };
const linksInsert = { take: "revoke insert on app.links from app", back: "grant insert (member_id) on app.links to app" };

test("[games/failures-with-a-game#making-a-new-link-fails]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId);
  const his = await otherDevice(browser);
  await join(his.page, juan.path);
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(page.getByRole("button", { name: "Opciones de Juan" })).toBeVisible();
  // Failing at the second step, too, must leave the old link in place.
  for (const right of [linksDelete, linksInsert]) {
    await without(right, async () => {
      await options(page, "Juan");
      await newLink(page).click();
      // The answer closes the options; the notice may still be the round before's.
      await expect(dialog(page)).toBeHidden();
      await expect(page.locator("main").getByRole("alert")).toHaveText(OOPS);
    });
    await his.page.goto(juan.path);
    await expect(heading(his.page)).toHaveText("Navidad en familia");
  }
  expect((await linkOf(id, "Juan")).id).toBe(juan.id);
  await his.context.close();
});

test("a person's options keep what the organizer saw when they opened them", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await open(page, `/games/${id}`, "Navidad en familia");
  const newer = await replaceLink(id, "Juan");
  await options(page, "Juan");
  await newLink(page).click();
  await expect(row(page, "Juan").getByRole("status")).toHaveText("Juan ya tiene un link más nuevo que el que veías.");
  expect((await linkOf(id, "Juan")).id).toBe(newer.id);
});
