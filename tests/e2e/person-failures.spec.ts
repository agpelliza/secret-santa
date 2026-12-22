// What a person sees when the app fails, or the connection drops, around profiles and exclusions.
import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { account, signedInDevice } from "../support/e2e";
import { heading, open, submitTwice } from "../support/games";
import { anasGame, calling, join, OOPS, without } from "../support/links";
import { box, listed, mark, openChoice, openSuggestions, pairs, pick, storedChoice, storedPairs, suggest, suggested, takeBack } from "../support/exclusions";
import { ABOUT, DETAIL, follow, homeOf, save, saved, TITLE, typeAbout, typeWish, wishes, written, wrote } from "../support/profiles";

const savingAbout = calling("save_about(uuid, bytea, uuid, text)");
const savingWish = calling("save_wish(uuid, bytea, uuid, uuid, text, text)");
const deletingWish = calling("delete_wish(uuid, bytea, uuid, uuid)");
const readingProfile = calling("read_profile(uuid, uuid, bytea, uuid)");
const savingChoice = calling("save_choice(uuid, bytea, uuid, uuid[], uuid[])");
const readingChoice = calling("read_choice(uuid, bytea, uuid)");
const suggesting = { take: "revoke insert on app.suggestions from app", back: "grant insert (game_id, one_id, other_id) on app.suggestions to app" };
const takingBack = { take: "revoke delete on app.suggestions from app", back: "grant delete on app.suggestions to app" };
const listing = { take: "revoke select on app.suggestions from app", back: "grant select on app.suggestions to app" };

const oops = (page: Page) => expect(page.locator("main").getByRole("alert")).toHaveText(OOPS);
/** The connection drops as the answer comes back: what was sent does arrive, if `arrives`. */
const dropAnswers = (page: Page, arrives: boolean) => page.route("**/play/**", async (route) => {
  if (route.request().method() !== "POST") return route.continue();
  if (arrives) await route.fetch({ maxRedirects: 0 });
  await route.abort();
});
const back = (page: Page) => page.unroute("**/play/**");

test("[profiles/failures-with-a-profile#saving-fails]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  const before = { about: "Antes", wishes: [{ title: "Medias", detail: null }] };
  await wrote(juan.member, before);
  await join(page, juan.path);
  const home = homeOf(juan);
  await typeAbout(page, home, "Después");
  await without(savingAbout, async () => { await save(page); await oops(page); });
  await expect(page.getByLabel(ABOUT)).toHaveValue("Después");
  expect(await written(juan.member)).toEqual(before);
  await typeWish(page, home, "Un libro", "Usado");
  await without(savingWish, async () => { await save(page); await oops(page); });
  await expect(page.getByLabel(TITLE)).toHaveValue("Un libro");
  await expect(page.getByLabel(DETAIL)).toHaveValue("Usado");
  expect(await written(juan.member)).toEqual(before);
  await open(page, `${home}/profile`, "Tu perfil");
  await follow(page, "Editar Medias");
  await page.getByLabel(DETAIL).fill("Rojas");
  const remove = () => page.getByRole("button", { name: "Borrar deseo" }).click();
  await without(deletingWish, async () => { await remove(); await oops(page); });
  await expect(page.getByLabel(TITLE)).toHaveValue("Medias");
  await expect(page.getByLabel(DETAIL)).toHaveValue("Rojas");
  expect(await written(juan.member)).toEqual(before);
  await remove();
  await saved(page, "Borramos el deseo.");
});

test("[profiles/failures-with-a-profile#the-answer-is-lost-while-adding-a-wish]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await typeWish(page, homeOf(juan), "Un libro", "Usado");
  await dropAnswers(page, true);
  await save(page);
  await oops(page);
  await expect(page.getByLabel(TITLE)).toHaveValue("Un libro");
  expect((await written(juan.member)).wishes).toHaveLength(1);
  await back(page);
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  await expect(wishes(page)).toHaveCount(1);
  expect((await written(juan.member)).wishes).toEqual([{ title: "Un libro", detail: "Usado" }]);
});

test("[profiles/failures-with-a-profile#the-answer-is-lost-while-adding-a-wish] after a refusal without scripts", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  // The scripts haven't loaded yet, so the browser sends the form itself.
  await page.route("**/_next/static/**/*.js*", (route) => route.abort());
  await typeWish(page, homeOf(juan), "");
  await page.unroute("**/_next/static/**/*.js*");
  await save(page);
  await expect(page.getByText("Escribí qué te gustaría.")).toBeVisible();
  await expect(page.getByLabel(TITLE)).toBeFocused();
  await page.getByLabel(TITLE).fill("Un libro");
  await dropAnswers(page, true);
  await save(page);
  await oops(page);
  await back(page);
  await save(page);
  await saved(page, "Guardamos tu deseo.");
  expect((await written(juan.member)).wishes).toEqual([{ title: "Un libro", detail: null }]);
});

test("[profiles/failures-with-a-profile#pressing-save-twice]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  let sent = 0;
  await page.route("**/play/**", async (route) => {
    if (route.request().method() === "POST") {
      sent++;
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    await route.continue();
  });
  await typeWish(page, homeOf(juan), "Un libro");
  await submitTwice(page);
  const button = page.getByRole("button", { name: "Guardando…" });
  await expect(button).toHaveAttribute("aria-busy", "true");
  await button.click({ force: true });
  await saved(page, "Guardamos tu deseo.");
  expect(sent).toBe(1);
  expect((await written(juan.member)).wishes).toHaveLength(1);
});

test("[profiles/failures-with-a-profile#opening-a-profile-fails]", async ({ page }) => {
  const { juan, vale } = await anasGame(await account());
  await join(page, juan.path);
  for (const [path, title] of [["profile", "Tu perfil"], [`people/${vale.member}`, "Vale"]] as const) {
    await open(page, `${homeOf(juan)}/${path}`, title);
    await without(readingProfile, async () => {
      await page.reload();
      await expect(heading(page)).toHaveText("Algo salió mal");
    });
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(heading(page)).toHaveText(title);
  }
});

test("[exclusions/failures-with-exclusions#saving-a-choice-fails]", async ({ page, context, browser }) => {
  const { accountId } = await signedInDevice(context);
  const { id, juan } = await anasGame(accountId, { people: ["Juan", "Vale", "Pedro"] });
  const his = await browser.newContext();
  const phone = await his.newPage();
  await join(phone, juan.path);
  await openChoice(phone, homeOf(juan));
  await mark(phone, ["Pedro"]);
  await without(savingChoice, async () => { await save(phone); await oops(phone); });
  expect(await listed(phone)).toEqual(["Ana", "Vale", "Pedro*"]);
  expect(await storedChoice(juan.member)).toEqual({});
  await suggested(id, "Vale", "Pedro");
  await openSuggestions(page, id);
  await pick(page, "Juan", "Vale");
  await without(suggesting, async () => { await suggest(page); await oops(page); });
  await expect(page.getByLabel("Una persona").locator("option:checked")).toHaveText("Juan");
  await expect(page.getByLabel("La otra").locator("option:checked")).toHaveText("Vale");
  await without(takingBack, async () => {
    // The first notice is still there, so this waits for the answer itself.
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), takeBack(page, "Vale y Pedro")]);
    await oops(page);
  });
  await expect(pairs(page)).toHaveText(["Vale y Pedro"]);
  await expect(page.getByLabel("Una persona").locator("option:checked")).toHaveText("Juan");
  expect(await storedPairs(id)).toEqual(["Vale y Pedro"]);
  await his.close();
});

test("[exclusions/failures-with-exclusions#opening-the-choice-fails]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await without(readingChoice, async () => {
    await page.reload();
    await expect(heading(page)).toHaveText("Algo salió mal");
  });
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(heading(page)).toHaveText("Con quién no querés que te toque");
});

test("[exclusions/failures-with-exclusions#opening-the-choice-fails] the organizer's suggestions", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { id } = await anasGame(accountId);
  await openSuggestions(page, id);
  await without(listing, async () => {
    await page.reload();
    await expect(heading(page)).toHaveText("Algo salió mal");
  });
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(heading(page)).toHaveText("A quiénes separar");
});

test("[exclusions/failures-with-exclusions#the-connection-drops-while-choosing]", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await openChoice(page, homeOf(juan));
  await box(page, "Vale").check();
  await dropAnswers(page, false);
  await save(page);
  await oops(page);
  expect(await listed(page)).toEqual(["Ana", "Vale*"]);
  await back(page);
  await save(page);
  await expect(page.getByRole("status")).toHaveText("Guardamos tu elección.");
  expect(await storedChoice(juan.member)).toEqual({ Ana: false, Vale: true });
});
