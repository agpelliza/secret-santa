"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { todayInBuenosAires } from "@/domain/dates";
import { readGameForm, textIn, typedIn, type FieldErrors, type Typed } from "@/domain/game-form";
import type { ListProblem } from "@/domain/names";
import { suggest, takeBack } from "@/server/exclusions";
import { addPeople, createGame, deleteGame, editGame, markSent as recordSent, removePerson, replaceLink, type OldLink } from "@/server/games";
import { orFailed } from "@/server/or-failed";
import { requireAccount } from "@/server/session";

export type GameFormState = { typed: Typed; errors: FieldErrors; notice: "failed" | "unsure" | "max" | null };

/**
 * Runs a change for the signed-in account. If the app itself fails, even while checking who
 * is signed in, it answers `failed`, so the form keeps what was typed.
 */
const changeAs = <T>(step: string, failed: T, run: (accountId: string) => Promise<T>) =>
  orFailed<T>(`games: ${step}`, failed, async () => run(await requireAccount()));

/** Opens a page after a change, with no older copy of any game's page left in the browser. */
function goTo(path: string): never {
  revalidatePath("/games", "layout");
  redirect(path);
}

export async function create(_previous: GameFormState, form: FormData): Promise<GameFormState> {
  const typed = typedIn(form);
  return changeAs<GameFormState>("creating", { typed, errors: {}, notice: "failed" }, async (accountId) => {
    const read = readGameForm(typed, todayInBuenosAires());
    if (!read.ok) return { typed, errors: read.errors, notice: null };
    const id = await createGame(accountId, read.values);
    return id ? goTo(`/games/${id}`) : { typed, errors: {}, notice: "max" };
  });
}

export async function edit(_previous: GameFormState, form: FormData): Promise<GameFormState> {
  const id = textIn(form, "game");
  const typed = typedIn(form);
  return changeAs<GameFormState>("editing", { typed, errors: {}, notice: "failed" }, async (accountId) => {
    const result = await editGame(accountId, id, typed, todayInBuenosAires());
    if (!result) notFound();
    if (result.ok) return goTo(`/games/${id}`);
    // Once the game is drawn, the form stops asking who plays.
    return { typed: result.errors.plays ? { ...typed, plays: null } : typed, errors: result.errors, notice: null };
  });
}

export type DeleteState = { failed: boolean };

/** Deletes a game. One that this account doesn't have, for whatever reason, is simply not there any more. */
export async function deleteForGood(_previous: DeleteState, form: FormData): Promise<DeleteState> {
  return changeAs<DeleteState>("deleting a game", { failed: true }, async (accountId) =>
    goTo((await deleteGame(accountId, textIn(form, "game"))) ? "/games?deleted" : "/games?gone"));
}

export type AddState = { list: string; error: ListProblem | null; left?: number; failed?: boolean };

export async function add(_previous: AddState, form: FormData): Promise<AddState> {
  const id = textIn(form, "game");
  const list = textIn(form, "list");
  return changeAs<AddState>("adding people", { list, error: null, failed: true }, async (accountId) => {
    const result = await addPeople(accountId, id, list);
    if (!result) notFound();
    if (result === "drawn") return goTo(`/games/${id}?closed`);
    if (!result.ok) {
      // The game may have changed since the page opened, and its preview must agree with this.
      revalidatePath("/games", "layout");
      return { list, error: result.error, left: result.left };
    }
    return goTo(`/games/${id}?added=${result.added}${result.skipped ? `&skipped=${result.skipped}` : ""}`);
  });
}

/** removed: the name of who was removed, or null if they were already gone. closed: the game was drawn first. */
export type RemoveAnswer = { removed: string | null } | { closed: true } | { failed: true };

export async function remove(form: FormData): Promise<RemoveAnswer> {
  return changeAs<RemoveAnswer>("removing a person", { failed: true }, async (accountId) => {
    const result = await removePerson(accountId, textIn(form, "game"), textIn(form, "person"));
    if (!result) notFound();
    revalidatePath("/games", "layout");
    return result === "drawn" ? { closed: true } : { removed: result.name };
  });
}

export type SentAnswer = { result: "sent" | OldLink | "failed" };

/** Records that a link was sent. The link itself is out by now, whatever this answers. */
export async function markSent(form: FormData): Promise<SentAnswer> {
  return changeAs<SentAnswer>("marking a link as sent", { result: "failed" }, async (accountId) => {
    const result = await recordSent(accountId, textIn(form, "game"), textIn(form, "person"), textIn(form, "link"));
    if (!result) notFound();
    revalidatePath("/games", "layout");
    return { result };
  });
}

export type NewLinkAnswer = { result: "made" | OldLink | "failed" };

export async function newLink(form: FormData): Promise<NewLinkAnswer> {
  return changeAs<NewLinkAnswer>("making a new link", { result: "failed" }, async (accountId) => {
    const seen = { id: textIn(form, "link"), used: textIn(form, "used") === "true" };
    const result = await replaceLink(accountId, textIn(form, "game"), textIn(form, "person"), seen);
    if (!result) notFound();
    revalidatePath("/games", "layout");
    return { result };
  });
}

/** one, other and undo are ids, as they were sent. */
export type SuggestionsState = { one: string; other: string; undo: string; result: "added" | "already" | "gone" | "taken" | null | "missing" | "same" | "failed" };

/** Suggests separating two people or, from a listed pair's own form, takes a suggestion back. */
export async function changeSuggestions(_previous: SuggestionsState, form: FormData): Promise<SuggestionsState> {
  const id = textIn(form, "game");
  const sent = { one: textIn(form, "one"), other: textIn(form, "other"), undo: textIn(form, "undo") };
  return changeAs<SuggestionsState>("changing the suggestions", { ...sent, result: "failed" }, async (accountId) => {
    if (!sent.undo && !(sent.one && sent.other)) return { ...sent, result: "missing" };
    if (!sent.undo && sent.one === sent.other) return { ...sent, result: "same" };
    const result = await (sent.undo ? takeBack(accountId, id, sent.undo) : suggest(accountId, id, sent.one, sent.other));
    if (!result) notFound();
    if (result === "drawn") return goTo(`/games/${id}?closed`);
    revalidatePath("/games", "layout");
    return { ...sent, result };
  });
}
