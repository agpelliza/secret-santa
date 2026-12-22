import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { inSpanish, misfits } from "../support/accessible";
import { account, db, signedInDevice } from "../support/e2e";
import { gameOf, heading, options, somePeople } from "../support/games";
import { anasGame, DEAD, join, linkOf, OOPS, otherDevice, replaceLink, USED, without, yes } from "../support/links";

const LONG = "Maximiliano Bartolomé Fernández Etchever";
const WIDE = "W".repeat(40);
const instagram = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 385.0.0.26.84";
const using = { take: "revoke execute on function app.use_link(uuid, bytea, uuid) from app", back: "grant execute on function app.use_link(uuid, bytea, uuid) to app" };

/** An accessible page that fits a 320 px wide phone, with every target large enough. */
async function good(page: Page, title: string) {
  await inSpanish(page, title);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await misfits(page), title).toEqual([]);
  await page.setViewportSize(size);
}

test("every page a link opens is accessible and fits a small phone", async ({ browser }) => {
  const id = await gameOf(await account(), { name: "W".repeat(60), organizer: "M".repeat(40), min: 100, people: [WIDE, LONG] });
  const [wide, long] = [await linkOf(id, WIDE), await linkOf(id, LONG)];
  const { context, page } = await otherDevice(browser, { userAgent: instagram });
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await page.goto(wide.path);
  await page.getByRole("button", { name: "Copiar link" }).click();
  await expect(page.getByLabel("Copiá este link y abrilo en Chrome o Safari:")).toBeVisible();
  await good(page, `¿Sos ${WIDE}?`);
  await page.getByRole("link", { name: "No soy yo" }).click();
  await good(page, `Este link es de ${WIDE}`);
  await page.goto(long.path);
  await without(using, async () => {
    await yes(page).click();
    await expect(page.getByText(OOPS)).toBeVisible();
  });
  await good(page, `¿Sos ${LONG}?`);
  await yes(page).click();
  await expect(page.getByText("¡Listo, ya estás en el juego!")).toBeVisible();
  await good(page, "W".repeat(60));
  await page.goto("/join/hola");
  await good(page, DEAD);
  const other = await otherDevice(browser);
  await other.page.goto(long.path);
  await good(other.page, USED);
  await Promise.all([context.close(), other.context.close()]);
});

test("the organizer's screen for a link is accessible, used or not", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const { juan } = await anasGame(accountId);
  await page.goto(juan.path);
  await good(page, "Este link es para Juan");
  await db()`update app.links set device_hash = '\\x01' where id = ${juan.id}::uuid`;
  await page.goto(juan.path);
  await expect(page.getByText("Ya se usó para entrar.")).toBeVisible();
  await good(page, "Este link es para Juan");
});

test("the organizer's list is accessible with links in every state, news in a row and a person's options open", async ({ page, context }) => {
  const { accountId } = await signedInDevice(context);
  const id = await gameOf(accountId, { people: [WIDE, LONG, "Vale", ...somePeople(20)] });
  await db()`update app.links set sent = true where id = ${(await linkOf(id, LONG)).id}::uuid`;
  await db()`update app.links set device_hash = '\\x01' where id = ${(await linkOf(id, "Vale")).id}::uuid`;
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  });
  await page.goto(`/games/${id}`);
  await good(page, "Navidad en familia");
  await page.getByRole("button", { name: `Mandar link a ${WIDE}` }).click();
  await expect(page.getByLabel(`Copiá este mensaje y mandáselo a ${WIDE}:`)).toBeVisible();
  await good(page, "Navidad en familia");
  await replaceLink(id, LONG);
  await page.getByRole("button", { name: `Mandar link a ${LONG}` }).click();
  await expect(page.locator("li").getByRole("alert")).toHaveText(/^El link que mandaste ya no funciona/);
  await good(page, "Navidad en familia");
  for (const name of [WIDE, "Vale"]) {
    await options(page, name);
    await expect(page.getByRole("dialog")).toHaveAccessibleName(name);
    await expect(page.getByRole("dialog").getByRole("heading")).toBeFocused();
    await good(page, "Navidad en familia");
    await page.keyboard.press("Escape");
  }
});

test("after confirming, focus moves to the page's heading", async ({ page }) => {
  const { juan } = await anasGame(await account());
  await join(page, juan.path);
  await expect(heading(page)).toBeFocused();
});
