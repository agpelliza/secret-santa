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
