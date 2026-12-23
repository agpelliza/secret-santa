// The form that creates and edits a game: what was typed, and either its values or one
// problem per field. The rules are in the games spec, "Create a game".
import { isDate, oneYearAfter } from "./dates";
import { length, NAME_MAX, tidyName } from "./names";

export const GAME_NAME_MAX = 60;
export const AMOUNT_MAX = 99_999_999;
/** The longest text a field takes before it is even cleaned: far more than any valid one. */
export const TYPED_MAX = 500;

/** How many months after its delivery a game can be kept, and how many unless the organizer chooses. */
export const KEEP_MONTHS = [1, 3, 6, 12, 24];
export const KEEP_USUAL = 12;

/** plays: whether the organizer plays, or null when the form doesn't ask it. keep: months. */
export type Typed = { name: string; you: string; date: string; from: string; to: string; keep: string; plays: boolean | null };
export type GameValues = { name: string; you: string; date: string; budgetMin: number | null; budgetMax: number | null; keepMonths: number; plays: boolean | null };
export type FieldErrors = {
  name?: "missing" | "long";
  you?: "missing" | "long" | "repeated";
  date?: "range";
  budget?: "amount" | "order";
  /** soon: the game would be deleted at once. */
  keep?: "unknown" | "soon";
  plays?: "drawn";
};

/** A whole amount of pesos, null if there is none, or NaN if it isn't one. */
export function readAmount(text: string): number | null {
  if (text.length > TYPED_MAX) return NaN;
  const tidy = tidyName(text);
  if (!tidy) return null;
  if (!/^\$? ?(?:\d+|[1-9]\d{0,2}(?:\.\d{3})+)$/.test(tidy)) return NaN;
  const amount = Number(tidy.replace(/[$ .]/g, ""));
  return amount >= 1 && amount <= AMOUNT_MAX ? amount : NaN;
}

/** The budget, and what is wrong with it. */
function readBudget({ from, to }: Typed): { budgetMin: number | null; budgetMax: number | null; problem?: "amount" | "order" } {
  const [budgetMin, budgetMax] = [readAmount(from), readAmount(to)];
  if (Number.isNaN(budgetMin) || Number.isNaN(budgetMax)) return { budgetMin, budgetMax, problem: "amount" };
  return { budgetMin, budgetMax, problem: budgetMin !== null && budgetMax !== null && budgetMin > budgetMax ? "order" : undefined };
}

/** A name as it is stored, and what is wrong with it. */
function readName(text: string, max: number): { name: string; problem?: "missing" | "long" } {
  if (text.length > TYPED_MAX) return { name: "", problem: "long" };
  const name = tidyName(text);
  return { name, problem: !name ? "missing" : length(name) > max ? "long" : undefined };
}

/** A form's text field, or an empty text if there is none or it is a file. */
export function textIn(form: FormData, field: string): string {
  const value = form.get(field);
  return typeof value === "string" ? value : "";
}

/** What was typed in the form, as it was. A browser sends nothing for an unticked box, so a form that has it says so. */
export function typedIn(form: FormData): Typed {
  const text = (field: string) => textIn(form, field);
  return { name: text("name"), you: text("you"), date: text("date"), from: text("from"), to: text("to"), keep: text("keep"), plays: form.has("asks-plays") ? form.get("plays") === "on" : null };
}

/** savedDate: when editing, the date the game already has, which is accepted even if past. */
export function readGameForm(typed: Typed, today: string, savedDate?: string): { ok: true; values: GameValues } | { ok: false; errors: FieldErrors } {
  const { name, problem: nameError } = readName(typed.name, GAME_NAME_MAX);
  const { name: you, problem: youError } = readName(typed.you, NAME_MAX);
  const { date, plays } = typed;
  const { budgetMin, budgetMax, problem: budgetError } = readBudget(typed);
  const keepMonths = KEEP_MONTHS.find((months) => String(months) === typed.keep);

  const errors: FieldErrors = {};
  if (nameError) errors.name = nameError;
  if (youError) errors.you = youError;
  const inRange = isDate(date) && date >= today && date <= oneYearAfter(today);
  if (!inRange && date !== savedDate) errors.date = "range";
  if (budgetError) errors.budget = budgetError;
  if (!keepMonths) return { ok: false, errors: { ...errors, keep: "unknown" } };

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, values: { name, you, date, budgetMin, budgetMax, keepMonths, plays } };
}
