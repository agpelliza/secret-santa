"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect, unstable_rethrow } from "next/navigation";
import { todayInBuenosAires } from "@/domain/dates";
import { readGameForm, type FieldErrors, type Typed } from "@/domain/game-form";
import type { ListProblem } from "@/domain/names";
import { addPeople, createGame, editGame, removePerson } from "@/server/games";
import { requireAccount } from "@/server/session";

export type GameFormState = { typed: Typed; errors: FieldErrors; notice: "failed" | "max" | null };

/**
 * Runs a change for the signed-in account. If the app itself fails, even while checking
 * who is signed in, it logs the step and answers `failed`, so the form keeps what was
 * typed. Only the error's code and message are logged: the rest can hold people's names.
 */
async function orFailed<T>(step: string, failed: T, run: (accountId: string) => Promise<T>): Promise<T> {
  try {
    return await run(await requireAccount());
  } catch (error) {
    unstable_rethrow(error);
    const { code, message } = error as { code?: string; message?: string };
    console.error(`games: ${step} failed:`, code ?? "", message ?? "");
    return failed;
  }
}

const text = (form: FormData, field: string) => String(form.get(field) ?? "");

/** Opens a page after a change, with no older copy of any game's page left in the browser. */
function goTo(path: string): never {
  revalidatePath("/games", "layout");
  redirect(path);
}

export async function create(_previous: GameFormState, form: FormData): Promise<GameFormState> {
  const read = readGameForm(form, todayInBuenosAires());
  const { typed } = read;
  return orFailed<GameFormState>("creating", { typed, errors: {}, notice: "failed" }, async (accountId) => {
    if (!read.ok) return { typed, errors: read.errors, notice: null };
    const id = await createGame(accountId, read.values);
    return id ? goTo(`/games/${id}`) : { typed, errors: {}, notice: "max" };
  });
}

export async function edit(_previous: GameFormState, form: FormData): Promise<GameFormState> {
  const id = text(form, "game");
  const today = todayInBuenosAires();
  const { typed } = readGameForm(form, today);
  return orFailed<GameFormState>("editing", { typed, errors: {}, notice: "failed" }, async (accountId) => {
    const result = await editGame(accountId, id, (savedDate) => readGameForm(form, today, savedDate));
    if (!result) notFound();
    return result.ok ? goTo(`/games/${id}`) : { typed, errors: result.errors, notice: null };
  });
}

export type AddState = { list: string; error: ListProblem | null; left?: number; failed?: boolean };

export async function add(_previous: AddState, form: FormData): Promise<AddState> {
  const id = text(form, "game");
  const list = text(form, "list");
  return orFailed<AddState>("adding people", { list, error: null, failed: true }, async (accountId) => {
    const result = await addPeople(accountId, id, list);
    if (!result) notFound();
    if (!result.ok) return { list, error: result.error, left: result.left };
    return goTo(`/games/${id}?added=${result.added}${result.skipped ? `&skipped=${result.skipped}` : ""}`);
  });
}

/** removed: the name of who was removed, or null if they were already gone. */
export type RemoveState = { removed: string | null } | { failed: true } | null;

export async function remove(_previous: RemoveState, form: FormData): Promise<RemoveState> {
  return orFailed<RemoveState>("removing a person", { failed: true }, async (accountId) => {
    const result = await removePerson(accountId, text(form, "game"), text(form, "person"));
    if (!result) notFound();
    revalidatePath("/games", "layout");
    return { removed: result.name };
  });
}
