import type { useFormatter } from "next-intl";

type Formatter = ReturnType<typeof useFormatter>;

/** A YYYY-MM-DD date in words, the same day whatever the time zone. */
export const inWords = (format: Formatter, date: string) =>
  format.dateTime(new Date(`${date}T00:00:00Z`), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** An amount in whole pesos, such as "$ 15.000". */
export const pesos = (format: Formatter, amount: number) =>
  format.number(amount, { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
