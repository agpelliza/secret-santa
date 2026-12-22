// The code in a link's address, and the apps whose own browser opens links (join-by-link,
// task 1.2). See the design: "The link" and "Pages and actions".
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { inAppBrowser } from "@/domain/in-app";
import { linkId, linkToken } from "@/server/link-token";

const saved = process.env.LINKS_KEY;
afterEach(() => {
  process.env.LINKS_KEY = saved;
});

describe("a link's token", () => {
  const id = randomUUID();

  it("is 43 characters that are safe in an address, always the same for a link, and gives its id back", () => {
    const token = linkToken(id);
    expect(token).toMatch(/^[\w-]{43}$/);
    expect(linkToken(id)).toBe(token);
    expect(linkId(token)).toBe(id);
  });

  it("differs for every link", () => {
    expect(linkToken(randomUUID())).not.toBe(linkToken(id));
  });

  it("is refused when it is cut, longer, or has something else in it", () => {
    const token = linkToken(id);
    for (const bad of ["", token.slice(0, -1), token.slice(1), `${token}A`, `${token}=`, `${token} `, `${token.slice(0, -1)}!`, "a".repeat(43), "%00", "ñ".repeat(43)]) {
      expect(linkId(bad), bad).toBeNull();
    }
  });

  it("is refused with any one bit changed, in the id or in the check", () => {
    const bytes = Buffer.from(linkToken(id), "base64url");
    for (let bit = 0; bit < bytes.length * 8; bit++) {
      const changed = Buffer.from(bytes);
      changed[bit >> 3]! ^= 1 << (bit & 7);
      expect(linkId(changed.toString("base64url")), `bit ${bit}`).toBeNull();
    }
  });

  it("is refused when written in another way that decodes to the same bytes", () => {
    const token = linkToken(id);
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    // The last letter carries 2 bits that decoding ignores.
    const twin = token.slice(0, -1) + letters[letters.indexOf(token.at(-1)!) ^ 1];
    expect(Buffer.from(twin, "base64url")).toEqual(Buffer.from(token, "base64url"));
    expect(linkId(twin)).toBeNull();
  });

  it("is refused with another key", () => {
    const token = linkToken(id);
    process.env.LINKS_KEY = Buffer.alloc(32, 7).toString("base64url");
    expect(linkId(token)).toBeNull();
  });

  it("can't be made or read without a key of 32 bytes or more", () => {
    const token = linkToken(id);
    for (const key of [undefined, "", Buffer.alloc(31, 1).toString("base64url")]) {
      if (key === undefined) delete process.env.LINKS_KEY;
      else process.env.LINKS_KEY = key;
      expect(() => linkToken(id)).toThrow(/LINKS_KEY/);
      expect(() => linkId(token)).toThrow(/LINKS_KEY/);
    }
  });
});

describe("another app's own browser", () => {
  it.each([
    ["Instagram on iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 385.0.0.26.84 (iPhone15,2; iOS 18_5; es_AR)"],
    ["Facebook on iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/512.0.0.38.109;FBBV/1]"],
    ["Facebook on Android", "Mozilla/5.0 (Linux; Android 15; SM-S921B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/137.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/512.0.0.38.109;]"],
    ["Messenger", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Messenger/500.0"],
    ["TikTok", "Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/137.0.0.0 Mobile Safari/537.36 musical_ly_2024 BytedanceWebview TikTok 40.1.3"],
  ])("is recognized: %s", (_what, name) => {
    expect(inAppBrowser(name)).toBe(true);
  });

  it.each([
    ["Safari", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"],
    ["Chrome on Android", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36"],
    ["Chrome on iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/137.0.7151.79 Mobile/15E148 Safari/604.1"],
    ["no name at all", null],
  ])("isn't seen in %s", (_what, name) => {
    expect(inAppBrowser(name)).toBe(false);
  });
});
