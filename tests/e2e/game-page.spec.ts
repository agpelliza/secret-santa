import { randomUUID } from "node:crypto";
import { expect, test } from "../support/test";
import { signedInDevice } from "../support/e2e";
import { gameOf, heading, open, people } from "../support/games";

test("[localization/dates-money-and-plurals#date-and-budget]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { date: "2026-12-24", min: 15_000, max: 25_000 });
  await open(page, `/games/${id}`, "Navidad en familia");
  await expect(page.getByText("Entrega: jueves, 24 de diciembre de 2026", { exact: true })).toBeVisible();
  await expect(page.getByText("Presupuesto: de $ 15.000 a $ 25.000", { exact: true })).toBeVisible();
});

test("amounts under 10.000 have their dot too", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { min: 900, max: 1500 });
  await page.goto(`/games/${id}`);
  await expect(page.getByText("Presupuesto: de $ 900 a $ 1.500", { exact: true })).toBeVisible();
});

test("[localization/dates-money-and-plurals#one-person]", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  await open(page, `/games/${await gameOf(accountId)}`, "Navidad en familia");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Juega 1 persona");
});

test.describe("in Tokyo", () => {
  test.use({ timezoneId: "Asia/Tokyo" });
  test("[localization/dates-money-and-plurals#device-in-another-time-zone]", async ({ page, context }) => {
    const { accountId } = await signedInDevice(context);
    await open(page, `/games/${await gameOf(accountId, { date: "2026-12-24" })}`, "Navidad en familia");
    await expect(page.getByText("Entrega: jueves, 24 de diciembre de 2026")).toBeVisible();
  });
});

test("[games/only-the-organizer-can-open-a-game#someone-else-s-game]", async ({ page, context, browser, baseURL }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: ["Juan"] });
  const stranger = await browser.newContext({ baseURL });
  await signedInDevice(stranger);
  const other = await stranger.newPage();
  for (const { path, title } of [
    { path: "", title: "Navidad en familia" },
    { path: "/edit", title: "Editar el juego" },
    { path: "/people/new", title: "Agregar personas" },
  ]) {
    await open(page, `/games/${id}${path}`, title);
    const answers = [];
    for (const game of [id, randomUUID(), "no-es-un-id"]) {
      const response = await other.goto(`/games/${game}${path}`);
      await expect(heading(other)).toHaveText("No encontramos esta página");
      answers.push([response!.status(), await other.locator("body").innerText()]);
    }
    expect(answers[0]![0]).toBe(404);
    expect(answers[1]).toEqual(answers[0]);
    expect(answers[2]).toEqual(answers[0]);
  }
  await stranger.close();
});

test("the game's page isn't kept by browsers or proxies", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const response = await page.goto(`/games/${await gameOf(accountId)}`);
  await expect(people(page)).toHaveCount(1);
  expect(response!.headers()["cache-control"]).toContain("no-store");
});
