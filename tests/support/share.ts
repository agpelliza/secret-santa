// A share menu and a clipboard for tests, as each kind of browser has them.
import type { Page } from "@playwright/test";

export type Share = "pick" | "close" | "fail" | "hold";

/** A share menu that picks an app, is closed, fails or stays open; or none. It keeps what it was given. */
export async function shareMenu(page: Page, answer: Share | null) {
  await page.addInitScript((how) => {
    const given: string[] = [];
    const share = (data: { text: string }) => {
      if (how === "hold" && given.length) return Promise.reject(new DOMException("already sharing", "InvalidStateError"));
      given.push(data.text);
      if (how === "close") return Promise.reject(new DOMException("closed", "AbortError"));
      if (how === "fail") return Promise.reject(new DOMException("not allowed", "NotAllowedError"));
      return how === "pick" ? Promise.resolve() : new Promise<void>((resolve) => Object.assign(window, { pickApp: resolve }));
    };
    Object.assign(window, { given });
    Object.defineProperty(navigator, "share", { value: how ? share : undefined, configurable: true });
  }, answer);
}
/** What the share menu was given. */
export const given = (page: Page) => page.evaluate(() => (window as unknown as { given: string[] }).given);
export const noClipboard = (page: Page) => page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
export const copied = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
