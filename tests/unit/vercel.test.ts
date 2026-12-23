// The daily cleanup's schedule (data-retention, task 4.2): once a day, before dawn in Buenos
// Aires, at an address that exists.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { GET } from "@/app/api/daily/route";

const root = new URL("../../", import.meta.url);

it("vercel.json calls the cleanup once a day, early in the morning", () => {
  const { crons } = JSON.parse(readFileSync(new URL("vercel.json", root), "utf8")) as { crons: { path: string; schedule: string }[] };
  expect(crons).toHaveLength(1);
  const [{ path, schedule }] = crons as [{ path: string; schedule: string }];
  expect(path).toBe("/api/daily");
  expect(GET).toBeTypeOf("function");
  const [, minute, hour] = /^(\d+) (\d+) \* \* \*$/.exec(schedule) ?? [];
  expect(Number(minute)).toBeLessThan(60);
  // Vercel's hours are in UTC, three more than in Buenos Aires.
  expect([3, 4, 5]).toContain(Number(hour) - 3);
});
