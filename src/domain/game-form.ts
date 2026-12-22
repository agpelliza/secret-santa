// The form that creates and edits a game: what was typed, and either its values or one
// problem per field. The rules are in the games spec, "Create a game".
import { isDate, oneYearAfter } from "./dates";
import { length, NAME_MAX, tidyName } from "./names";

export const GAME_NAME_MAX = 60;
export const AMOUNT_MAX = 99_999_999;

export type Typed = { name: string; you: string; date: string; from: string; to: string; plays: boolean };
export type GameValues = { name: string; you: string; date: string; budgetMin: number | null; budgetMax: number | null; plays: boolean };
export type FieldErrors = {
  name?: "missing" | "long";
  you?: "missing" | "long" | "repeated";
  date?: "range";
  budget?: "amount" | "order";
};

/** A whole amount of pesos, null if there is none, or NaN if it isn't one. */
export function readAmount(text: string): number | null {
  const tidy = tidyName(text);
  if (!tidy) return null;
  if (!/^\$? ?(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(tidy)) return NaN;
  const amount = Number(tidy.replace(/[$ .]/g, ""));
  return amount >= 1 && amount <= AMOUNT_MAX ? amount : NaN;
}

const nameProblem = (name: string, max: number) => (!name ? "missing" : length(name) > max ? "long" : undefined);

/** savedDate: when editing, the date the game already has, which is accepted even if past. */
export function readGameForm(
  form: FormData,
  today: string,
  savedDate?: string,
): { ok: true; typed: Typed; values: GameValues } | { ok: false; typed: Typed; errors: FieldErrors } {
  const text = (field: string) => {
    const value = form.get(field);
    return typeof value === "string" ? value : "";
  };
  const typed: Typed = { name: text("name"), you: text("you"), date: text("date"), from: text("from"), to: text("to"), plays: form.get("plays") === "on" };
  const name = tidyName(typed.name);
  const you = tidyName(typed.you);
  const { date, plays } = typed;
  const budgetMin = readAmount(typed.from);
  const budgetMax = readAmount(typed.to);

  const errors: FieldErrors = {};
  const nameError = nameProblem(name, GAME_NAME_MAX);
  if (nameError) errors.name = nameError;
  const youError = nameProblem(you, NAME_MAX);
  if (youError) errors.you = youError;
  const inRange = isDate(date) && date >= today && date <= oneYearAfter(today);
  if (!inRange && date !== savedDate) errors.date = "range";
  if (Number.isNaN(budgetMin) || Number.isNaN(budgetMax)) errors.budget = "amount";
  else if (budgetMin !== null && budgetMax !== null && budgetMin > budgetMax) errors.budget = "order";

  return Object.keys(errors).length ? { ok: false, typed, errors } : { ok: true, typed, values: { name, you, date, budgetMin, budgetMax, plays } };
}
