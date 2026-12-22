"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { todayInBuenosAires } from "@/domain/dates";
import { readGameForm, type FieldErrors, type Typed } from "@/domain/game-form";
import { createGame } from "@/server/games";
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
