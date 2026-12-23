import { describe, expect, it } from "vitest";
import { todayInBuenosAires } from "@/domain/dates";
import { readAmount, readGameForm, typedIn } from "@/domain/game-form";

const TODAY = "2026-12-22";
const form = (changes: Record<string, string | null> = {}) => {
  const data = new FormData();
  const fields = { name: "Navidad en familia", you: "Ana", date: "2026-12-24", from: "15.000", to: "25.000", keep: "12", "asks-plays": "yes", plays: "on", ...changes };
  for (const [key, value] of Object.entries(fields)) if (value !== null) data.set(key, value);
  return data;
};
const read = (data: FormData, today: string, savedDate?: string) => readGameForm(typedIn(data), today, savedDate);
const errorsOf = (changes: Record<string, string | null>, savedDate?: string) => {
  const result = read(form(changes), TODAY, savedDate);
  return result.ok ? {} : result.errors;
};

describe("readGameForm", () => {
  it("reads the values, tidied", () => {
    expect(read(form({ name: "  Navidad \t en  familia\u200b ", you: " Ana " }), TODAY)).toMatchObject({
      ok: true,
      values: { name: "Navidad en familia", you: "Ana", date: "2026-12-24", budgetMin: 15_000, budgetMax: 25_000, keepMonths: 12, plays: true },
    });
    expect(read(form({ from: "", to: " ", plays: null }), TODAY)).toMatchObject({ ok: true, values: { budgetMin: null, budgetMax: null, plays: false } });
  });

  it("gives back what was typed, as it was", () => {
    expect(typedIn(form({ name: "  x ", from: "20 lucas", plays: null }))).toEqual({ name: "  x ", you: "Ana", date: "2026-12-24", from: "20 lucas", to: "25.000", keep: "12", plays: false });
  });

  it("doesn't take a box that the form didn't show for one that was unticked", () => {
    expect(typedIn(form({ "asks-plays": null, plays: null })).plays).toBeNull();
    expect(read(form({ "asks-plays": null }), TODAY)).toMatchObject({ ok: true, values: { plays: null } });
  });

  it("reports every problem at once", () => {
    expect(errorsOf({ name: " ", you: "\u200b", date: "", from: "0" })).toEqual({ name: "missing", you: "missing", date: "range", budget: "amount" });
  });

  it("allows names of 60 and 40 characters, and no more", () => {
    expect(errorsOf({ name: "ñ".repeat(60), you: "🎁".repeat(40) })).toEqual({});
    expect(errorsOf({ name: "ñ".repeat(61), you: "n".repeat(41) })).toEqual({ name: "long", you: "long" });
  });

  it("refuses a huge text at once, without cleaning it first", () => {
    // Putting these accents in order takes time that grows with the square of their number.
    const accents = `a${"\u0301\u0316".repeat(200_000)}`;
    const start = performance.now();
    expect(errorsOf({ name: accents, you: accents, from: accents, to: accents })).toEqual({ name: "long", you: "long", budget: "amount" });
    expect(performance.now() - start).toBeLessThan(100);
  });

  it("allows dates from today to one year from today", () => {
    for (const date of ["2026-12-22", "2027-12-22"]) expect(errorsOf({ date }), date).toEqual({});
    for (const date of ["2026-12-21", "2027-12-23", "2027-02-29", "mañana"]) expect(errorsOf({ date }), date).toEqual({ date: "range" });
  });

  it("[games/create-a-game#today-in-buenos-aires] at 22:30 in Buenos Aires, today is still allowed", () => {
    const today = todayInBuenosAires(new Date("2026-12-24T01:30:00Z"));
    expect(read(form({ date: "2026-12-23" }), today)).toMatchObject({ ok: true, values: { date: "2026-12-23" } });
    expect(read(form({ date: "2026-12-22" }), today).ok).toBe(false);
  });

  it("allows a date that has passed only if it is the one the game had", () => {
    expect(errorsOf({ date: "2026-12-01" }, "2026-12-01")).toEqual({});
    expect(errorsOf({ date: "2026-12-02" }, "2026-12-01")).toEqual({ date: "range" });
  });

  it("takes only the times that are offered", () => {
    for (const months of [1, 3, 6, 12, 24]) expect(read(form({ keep: String(months) }), TODAY)).toMatchObject({ ok: true, values: { keepMonths: months } });
    for (const keep of [null, "", "0", "60", "-1", "1.0", " 12", "12 ", "1e0", "0x1", "2 años", "1".repeat(100_000)]) expect(errorsOf({ keep }), String(keep).slice(0, 20)).toEqual({ keep: "unknown" });
  });

  it("checks the budget's order, with either end alone allowed", () => {
    expect(errorsOf({ from: "25.000", to: "15.000" })).toEqual({ budget: "order" });
    expect(errorsOf({ from: "15.000", to: "15000" })).toEqual({});
    expect(errorsOf({ to: "" })).toEqual({});
    expect(errorsOf({ from: "" })).toEqual({});
  });
});

describe("readAmount", () => {
  it.each<[string, number | null]>([
    ["", null], ["  ", null], ["15000", 15_000], ["15.000", 15_000], ["$ 15.000", 15_000], ["$15000", 15_000], [" 1 ", 1], ["99.999.999", 99_999_999], ["1.234.567", 1_234_567],
  ])("%j is %j", (text, amount) => {
    expect(readAmount(text)).toBe(amount);
  });

  it.each(["0", "20 lucas", "15000,50", "15.00", "0.500", "015.000", "15,000", "1.5000", "-5", "1e5", "100.000.000", "$", "٣٠٠٠", "15 000"])("%j isn't an amount", (text) => {
    expect(readAmount(text)).toBeNaN();
  });
});
