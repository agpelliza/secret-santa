"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { todayInBuenosAires } from "@/domain/dates";
import { readGameForm, typedIn, type FieldErrors, type Typed } from "@/domain/game-form";
import type { ListProblem } from "@/domain/names";
import { addPeople, createGame, editGame, removePerson } from "@/server/games";
import { orFailed } from "@/server/or-failed";
import { requireAccount } from "@/server/session";

export type GameFormState = { typed: Typed; errors: FieldErrors; notice: "failed" | "max" | null };

/**
 * Runs a change for the signed-in account. If the app itself fails, even while checking who
 * is signed in, it answers `failed`, so the form keeps what was typed.
 */
const changeAs = <T>(step: string, failed: T, run: (accountId: string) => Promise<T>) =>
  orFailed<T>(`games: ${step}`, failed, async () => run(await requireAccount()));

const text = (form: FormData, field: string) => String(form.get(field) ?? "");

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
  const id = text(form, "game");
  const typed = typedIn(form);
  return changeAs<GameFormState>("editing", { typed, errors: {}, notice: "failed" }, async (accountId) => {
    const result = await editGame(accountId, id, typed, todayInBuenosAires());
    if (!result) notFound();
    return result.ok ? goTo(`/games/${id}`) : { typed, errors: result.errors, notice: null };
  });
}

export type AddState = { list: string; error: ListProblem | null; left?: number; failed?: boolean };

export async function add(_previous: AddState, form: FormData): Promise<AddState> {
  const id = text(form, "game");
  const list = text(form, "list");
  return changeAs<AddState>("adding people", { list, error: null, failed: true }, async (accountId) => {
    const result = await addPeople(accountId, id, list);
    if (!result) notFound();
    if (!result.ok) {
      // The game may have changed since the page opened, and its preview must agree with this.
      revalidatePath("/games", "layout");
      return { list, error: result.error, left: result.left };
    }
    return goTo(`/games/${id}?added=${result.added}${result.skipped ? `&skipped=${result.skipped}` : ""}`);
  });
}

/** removed: the name of who was removed, or null if they were already gone. */
export type RemoveState = { removed: string | null } | { failed: true } | null;

export async function remove(_previous: RemoveState, form: FormData): Promise<RemoveState> {
  return changeAs<RemoveState>("removing a person", { failed: true }, async (accountId) => {
    const result = await removePerson(accountId, text(form, "game"), text(form, "person"));
    if (!result) notFound();
    revalidatePath("/games", "layout");
    return { removed: result.name };
  });
}
