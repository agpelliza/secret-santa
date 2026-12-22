import { describe, expect, it } from "vitest";
import { isDate, oneYearAfter, todayInBuenosAires } from "@/domain/dates";

describe("dates", () => {
  it("today is the day in Buenos Aires, three hours behind UTC", () => {
    expect(todayInBuenosAires(new Date("2026-12-24T01:30:00Z"))).toBe("2026-12-23");
    expect(todayInBuenosAires(new Date("2026-12-24T02:59:59Z"))).toBe("2026-12-23");
    expect(todayInBuenosAires(new Date("2026-12-24T03:00:00Z"))).toBe("2026-12-24");
  });

  it("one year after is the same day, or 28 February", () => {
    expect(oneYearAfter("2026-12-24")).toBe("2027-12-24");
    expect(oneYearAfter("2028-02-29")).toBe("2029-02-28");
    expect(oneYearAfter("2027-02-28")).toBe("2028-02-28");
  });

  it("knows a real date from anything else", () => {
    expect(isDate("2028-02-29")).toBe(true);
    for (const bad of ["", "2026-02-29", "2026-13-01", "2026-12-32", "24/12/2026", "2026-12-24T00:00", "0000-00-00", "+12026-12-24"]) expect(isDate(bad), bad).toBe(false);
  });
});
