"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { textIn } from "@/domain/game-form";
import { readAbout, readWish, type TypedWish, type WishErrors } from "@/domain/profile";
import { orFailed } from "@/server/or-failed";
import { deleteWish, saveAbout, saveWish } from "@/server/profiles";
import { askerFrom, type AskerAt } from "./asker";

/** Runs a change for whoever the form is for. If the app itself fails, it answers `failed`. */
const changeAs = <T>(step: string, failed: T, form: FormData, run: (asker: AskerAt) => Promise<T>) =>
  orFailed<T>(`profile: ${step}`, failed, async () => run(await askerFrom(textIn(form, "home"))));

/** Opens a page after a change, with no older copy of any page left in the browser. */
function goTo(path: string): never {
  revalidatePath("/", "layout");
  redirect(path);
}

/** length: how long the text is, when that's too long. */
export type AboutState = { typed: string; length: number | null; failed?: boolean };

export async function writeAbout(_previous: AboutState, form: FormData): Promise<AboutState> {
  const typed = textIn(form, "about");
  return changeAs<AboutState>("saving a text", { typed, length: null, failed: true }, form, async (asker) => {
    const read = readAbout(typed);
    if (!read.ok) return { typed, length: read.length };
    // Whoever lost their access gets their own page, which says why.
    return goTo((await saveAbout(asker, read.about)) ? `${asker.home}/profile?saved=about` : asker.home);
  });
}

/** id: the wish's, so that sending the form again after a failure changes the same one. */
export type WishState = { id: string; typed: TypedWish; errors: WishErrors; notice: "failed" | "full" | null };

/** Saves a wish or, with the form's other button, deletes it. */
export async function writeWish(_previous: WishState, form: FormData): Promise<WishState> {
  const id = textIn(form, "wish");
  const typed = { title: textIn(form, "title"), detail: textIn(form, "detail") };
  const answer = (rest: Partial<WishState>): WishState => ({ id, typed, errors: {}, notice: null, ...rest });
  if (form.has("delete")) {
    return changeAs("deleting a wish", answer({ notice: "failed" }), form, async (asker) =>
      goTo((await deleteWish(asker, id)) ? `${asker.home}/profile?saved=deleted` : asker.home));
  }
  return changeAs("saving a wish", answer({ notice: "failed" }), form, async (asker) => {
    const read = readWish(typed);
    if (!read.ok) return answer({ errors: read.errors });
    const saved = await saveWish(asker, id, read.wish);
    return saved === "full" ? answer({ notice: "full" }) : goTo(saved ? `${asker.home}/profile?saved=wish` : asker.home);
  });
}
