"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { textIn } from "@/domain/game-form";
import { drawGame, type DrawAnswer } from "@/server/draw";
import { findGame } from "@/server/games";
import { orFailed } from "@/server/or-failed";
import { requireAccount } from "@/server/session";
import { namesOf } from "./namesOf";

/** Why the draw couldn't be made: `still`, once names were given in the game, or by what (see DrawAnswer). left: whom to name. */
export type Refusal = { why: "still" | Extract<DrawAnswer, { answer: "short" }>["by"]; left: Left };
/** Names, and how many were named the first time: those who left since aren't in the names. */
export type Left = { names: string[]; named: number };
export type DrawState = { refusal: Refusal | null; failed: boolean };

/** Draws a game or, when it can't be done, answers whom to name. */
export async function draw(_previous: DrawState, form: FormData): Promise<DrawState> {
  const id = textIn(form, "game");
  return orFailed<DrawState>("draw: drawing", { refusal: null, failed: true }, async () => {
    const account = await requireAccount();
    const result = await drawGame(account, id, form.has("own"));
    if (!result) notFound();
    revalidatePath("/games", "layout");
    switch (result.answer) {
      case "drawn":
        redirect(`/games/${id}?drawn`);
      case "already":
      case "few":
        redirect(`/games/${id}`);
      case "untried":
        redirect(`/games/${id}/draw`);
    }
    const game = (await findGame(account, id)) ?? notFound();
    const names = namesOf(game, result.people, await getTranslations("game"));
    return result.answer === "still"
      ? { refusal: { why: "still", left: { names, named: result.named } }, failed: false }
      : { refusal: { why: result.by, left: { names, named: names.length } }, failed: false };
  });
}
