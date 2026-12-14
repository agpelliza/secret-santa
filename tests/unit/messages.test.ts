import { describe, expect, it } from "vitest";
import { defaultLocale, locales } from "../../src/i18n/config";
import esAR from "../../messages/es-AR.json";

function keys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("messages", () => {
  it("defaults to Spanish (Argentina)", () => {
    expect(defaultLocale).toBe("es-AR");
    expect(locales).toContain(defaultLocale);
  });

  it("has no empty message", () => {
    for (const key of keys(esAR)) {
      const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], esAR);
      expect(typeof value, key).toBe("string");
      expect((value as string).trim(), key).not.toBe("");
    }
  });
});
