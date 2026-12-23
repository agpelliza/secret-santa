// People's names and pasted lists of them. The browser's preview and the server run this
// same code. The rules are numbered in the participants spec, "Add people".

export const NAME_MAX = 40;
export const LIST_MAX = 20_000;
export const PEOPLE_MAX = 50;
/** How many must play for a game to work: with 2, each would know who gives them. */
export const PLAYERS_MIN = 3;

/** How many characters a text has, counted as Postgres's char_length does. */
export const length = (text: string) => [...text].length;

/**
 * Drops invisible characters (control and format ones), and writes each accent one way.
 * U+FEFF is one of them, though JavaScript calls it white space. Only for text of a limited
 * length: ordering many accents takes time that grows with the square of their number.
 */
const clean = (text: string) => text.replace(/\ufeff|(?!\s)[\p{Cc}\p{Cf}]/gu, "").normalize("NFC");

/** A name as it is stored: cleaned, with single spaces and none around it. */
export const tidyName = (text: string) => clean(text).replace(/\s+/g, " ").trim();

/** Whether a word has text on both sides of an "@". */
const isEmail = (word: string) => /[^@]@+[^@]/.test(word);

/** The names in a list, in order, repeated ones included. */
export function readNames(text: string): string[] {
  return clean(text)
    .replace(/[^\S\n]+/g, " ")
    .split(/[\n,;]+| (?:[yY]|e(?= (?:[iIíÍ]|[hH][iI]))) /)
    .map(readName)
    .filter(Boolean);
}

/** One part of a list, without its emails, list marks and loose "y" or "e". */
function readName(part: string): string {
  const words = part.split(" ").some(isEmail) ? part.replace(/[<>()[\]"]/g, " ").split(" ") : part.split(" ");
  return words
    .filter((word) => word && !isEmail(word))
    .join(" ")
    .replace(/^(?: ?(?:[-–—•*·]|\d+[.)]))+ ?/, "")
    .replace(/^(?:[yY](?: |$)|e (?=[iIíÍ]|[hH][iI]))/, "")
    .replace(/ y$/, "");
}

export type ListProblem = "list_long" | "none" | "name_long" | "repeated" | "full" | "over";
export type ListCheck = { ok: true; names: string[]; skipped: number } | { ok: false; error: ListProblem; left?: number };

/** Whether a list is too long to read. A form sends a new line as two characters; it counts as one. */
export const isListTooLong = (text: string) => length(text.replace(/\r\n/g, "\n")) > LIST_MAX;

/** What adding a list to a game would do, given the names already in it. */
export function checkList(text: string, taken: string[]): ListCheck {
  if (isListTooLong(text)) return { ok: false, error: "list_long" };
  const all = readNames(text);
  if (!all.length) return { ok: false, error: "none" };
  if (all.some((name) => length(name) > NAME_MAX)) return { ok: false, error: "name_long" };
  const seen = new Set(taken.map((name) => name.toLowerCase()));
  const names = all.filter((name) => !seen.has(name.toLowerCase()) && seen.add(name.toLowerCase()));
  if (!names.length) return { ok: false, error: "repeated" };
  const left = PEOPLE_MAX - taken.length;
  if (left <= 0) return { ok: false, error: "full" };
  if (names.length > left) return { ok: false, error: "over", left };
  return { ok: true, names, skipped: all.length - names.length };
}

/** Names joined as Spanish does: "Ana, Juan y Vale", but "Juan e Inés". */
export function listOf(names: string[]): string {
  if (names.length < 2) return names.join();
  const last = names[names.length - 1]!;
  return `${names.slice(0, -1).join(", ")} ${/^(?:i|hi(?!\u0301?e))/i.test(last.normalize("NFD")) ? "e" : "y"} ${last}`;
}
