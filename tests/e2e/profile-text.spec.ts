import type { Page } from "@playwright/test";
import { expect, test } from "../support/test";
import { misfits } from "../support/accessible";
import { account } from "../support/e2e";
import { open } from "../support/games";
import { anasGame, join, otherDevice } from "../support/links";
import { about, homeOf, save, saved, typeAbout, typeWish, wish } from "../support/profiles";

/** Juan writes, and Vale opens his profile. Both see it: he on "Tu perfil", she on his page. */
async function readers(page: Page, browser: import("@playwright/test").Browser, { text, wishes = [] }: { text?: string; wishes?: [string, string][] }) {
  const { juan, vale } = await anasGame(await account());
  await join(page, juan.path);
  if (text) {
    await typeAbout(page, homeOf(juan), text);
    await save(page);
    await saved(page, "Guardamos tu perfil.");
  }
  for (const [title, detail] of wishes) {
    await typeWish(page, homeOf(juan), title, detail);
    await save(page);
    await saved(page, "Guardamos tu deseo.");
  }
  const hers = await otherDevice(browser);
  await join(hers.page, vale.path);
  await open(hers.page, `${homeOf(vale)}/people/${juan.member}`, "Juan");
  return { views: [page, hers.page], done: () => hers.context.close() };
}
const addresses = (page: Page) => page.locator("main a[target=_blank]");

test("[profiles/text-people-write-is-shown-as-text#markup-in-a-profile]", async ({ page, browser }) => {
  const MARKUP = "<b>Hola</b> <script>alert(1)</script>";
  const { views, done } = await readers(page, browser, { text: MARKUP, wishes: [[MARKUP, MARKUP]] });
  for (const view of views) {
    let ran = false;
    view.on("dialog", (dialog) => { ran = true; void dialog.dismiss(); });
    await view.reload();
    await expect(about(view)).toHaveText(MARKUP);
    await expect(view.locator(".wish b")).toHaveText(MARKUP);
    await expect(view.locator(".wish .muted")).toHaveText(MARKUP);
    await expect(view.locator("main .written b, main .wish b b, main script")).toHaveCount(0);
    expect(ran).toBe(false);
  }
  await done();
});

test("[profiles/text-people-write-is-shown-as-text#a-web-address]", async ({ page, browser }) => {
  const { views, done } = await readers(page, browser, { wishes: [["Este libro", "Este: https://ejemplo.com/libro?id=1. Gracias"]] });
  for (const view of views) {
    await expect(addresses(view)).toHaveText(["https://ejemplo.com/libro?id=1"]);
    await expect(addresses(view)).toHaveAttribute("href", "https://ejemplo.com/libro?id=1");
    await expect(addresses(view)).toHaveAttribute("rel", "noopener noreferrer");
    await expect(wish(view, "Este libro")).toContainText("Este: https://ejemplo.com/libro?id=1. Gracias");
  }
  const [, hers] = views;
  await hers!.context().route("https://ejemplo.com/**", (route) => route.fulfill({ body: "Un libro" }));
  const [tab] = await Promise.all([hers!.context().waitForEvent("page"), addresses(hers!).click()]);
  await expect(tab).toHaveURL("https://ejemplo.com/libro?id=1");
  await expect(hers!.getByRole("heading", { level: 1 })).toHaveText("Juan");
  await done();
});

test("[profiles/text-people-write-is-shown-as-text#brackets-and-quotes-around-an-address]", async ({ page, browser }) => {
  const text = "(mirá https://es.wikipedia.org/wiki/Rosa_(color)), “https://ejemplo.com/a” y <Https://ejemplo.com/b>…";
  const { views, done } = await readers(page, browser, { text });
  for (const view of views) {
    await expect(addresses(view)).toHaveText(["https://es.wikipedia.org/wiki/Rosa_(color)", "https://ejemplo.com/a", "Https://ejemplo.com/b"]);
    await expect(about(view)).toHaveText(text);
  }
  await done();
});

test("[profiles/text-people-write-is-shown-as-text#not-a-web-address]", async ({ page, browser }) => {
  const text = "javascript:alert(1) www.ejemplo.com http:// data:text/html,hola";
  const { views, done } = await readers(page, browser, { text, wishes: [["https://ejemplo.com", text]] });
  for (const view of views) {
    await expect(about(view)).toHaveText(text);
    await expect(wish(view, "https://ejemplo.com")).toContainText(text);
    await expect(addresses(view)).toHaveCount(0);
    for (const href of await view.locator("main a").evaluateAll((links) => links.map((link) => link.getAttribute("href")))) expect(href).toMatch(/^\/play\//);
  }
  await done();
});

test("[profiles/text-people-write-is-shown-as-text#a-long-word]", async ({ page, browser }) => {
  const word = "M".repeat(80);
  const { views, done } = await readers(page, browser, { text: word, wishes: [[word, `https://ejemplo.com/${word}`], ["Otro", word]] });
  for (const view of views) {
    await view.setViewportSize({ width: 320, height: 640 });
    await expect(about(view)).toHaveText(word);
    expect((await about(view).boundingBox())!.height).toBeGreaterThan(40);
    expect(await view.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    expect((await misfits(view)).filter((misfit) => !misfit.startsWith("https://"))).toEqual([]);
  }
  await done();
});
