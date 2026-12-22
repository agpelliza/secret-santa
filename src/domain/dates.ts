// Dates without a time, as YYYY-MM-DD text, which also sorts them. A Date would turn them
// into a moment, and that moment is another day in some time zones.

const buenosAires = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" });

export const todayInBuenosAires = (now = new Date()) => buenosAires.format(now);

/** Whether a text is a real date, such as 2028-02-29. */
export function isDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** The same day next year; for 29 February, the 28th. */
export function oneYearAfter(date: string): string {
  const next = `${String(Number(date.slice(0, 4)) + 1).padStart(4, "0")}${date.slice(4)}`;
  return isDate(next) ? next : `${next.slice(0, 8)}28`;
}
