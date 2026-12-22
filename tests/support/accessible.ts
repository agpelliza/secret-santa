import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** No WCAG 2.2 A or AA violations, nor best-practice ones. */
export async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

/** An accessible page in Spanish, with the given main heading. */
export async function inSpanish(page: Page, heading: string) {
  await expect(page.locator("html")).toHaveAttribute("lang", "es-AR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  // After a server action's redirect, Next.js streams the new page's <title> in just after
  // its content; the page must get one, and axe then checks the page whole.
  await expect(page).toHaveTitle(/\S/);
  await accessible(page);
}

/** An accessible page that fits a 320 px wide phone, with every target large enough. */
export async function good(page: Page, heading: string) {
  await inSpanish(page, heading);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await misfits(page), heading).toEqual([]);
  await page.setViewportSize(size);
}

/** What doesn't fit the screen, and the targets smaller than 44 × 44 px. */
export const misfits = (page: Page) => page.evaluate(() => {
  const found = document.documentElement.scrollWidth > innerWidth ? ["the page scrolls sideways"] : [];
  for (const target of document.querySelectorAll("main a, main button, header a, header button, input:not([type=hidden], [type=checkbox]), textarea, select, .check")) {
    // An address inside what someone wrote is as tall as its line, which WCAG allows.
    if (target.closest(".written, .wish .muted")) continue;
    const { width, height, right } = target.getBoundingClientRect();
    if (!width && !height) continue;
    if (width < 43.5 || height < 43.5 || right > innerWidth) found.push(`${target.textContent || target.getAttribute("aria-label")}: ${width} × ${height}, to ${right}`);
  }
  return found;
});
