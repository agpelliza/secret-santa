// What people write about themselves: a text and wishes, cleaned and checked. The rules
// are in the profiles spec, "Write a profile" and "Add wishes".
import { length } from "./names";

export const ABOUT_MAX = 1000;
export const WISHES_MAX = 20;
export const WISH_TITLE_MAX = 80;
export const WISH_DETAIL_MAX = 300;

// Written with RegExp, since TypeScript's target doesn't take the v flag in a literal.
// U+FEFF is a format character, though JavaScript calls it white space.
const HIDDEN = new RegExp("\\p{RGI_Emoji}|\\ufeff|(?!\\s)[\\p{Cc}\\p{Cf}]", "gv");
const ONE_HIDDEN = /^[\p{Cc}\p{Cf}]$/u;

/** Drops control and format characters, except those that hold an emoji together. */
const visible = (text: string) => text.replace(HIDDEN, (found) => (ONE_HIDDEN.test(found) ? "" : found));

/** A text about oneself as it is stored, or how long it is if that's too long. */
export function readAbout(typed: string): { ok: true; about: string } | { ok: false; length: number } {
  const about = visible(typed.replace(/\r\n?/g, "\n"))
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\n+|\n+$/g, "");
  const size = length(about);
  return size > ABOUT_MAX ? { ok: false, length: size } : { ok: true, about };
}

export type TypedWish = { title: string; detail: string };
export type Wish = { title: string; detail: string | null };
export type WishErrors = { title?: "missing" | "long"; detail?: "long" };

const oneLine = (text: string) => visible(text).replace(/\s+/g, " ").trim();

/** A wish as it is stored, or what is wrong with it. */
export function readWish(typed: TypedWish): { ok: true; wish: Wish } | { ok: false; errors: WishErrors } {
  const title = oneLine(typed.title);
  const detail = oneLine(typed.detail);
  const errors: WishErrors = {};
  if (!title) errors.title = "missing";
  else if (length(title) > WISH_TITLE_MAX) errors.title = "long";
  if (length(detail) > WISH_DETAIL_MAX) errors.detail = "long";
  return errors.title || errors.detail ? { ok: false, errors } : { ok: true, wish: { title, detail: detail || null } };
}
