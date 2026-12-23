// The daily cleanup: what it deletes, and when, is decided by the database's functions alone.
import { db } from "./db";
import { orFailed } from "./or-failed";

/** Runs a part that says how many it deleted; null if it failed. */
const count = (part: string, run: () => Promise<{ deleted: number }[]>) => orFailed<number | null>(part, null, async () => (await run())[0]!.deleted);

/**
 * Deletes the games and unused accounts whose time came, and old sign-in data. Each part runs
 * by itself, so one that fails doesn't stop the others, and the next cleanup does what was
 * left. An account goes after its last game. Logs only how many, and answers whether all went well.
 */
export async function cleanUp(): Promise<boolean> {
  const games = await count("daily: deleting games", () => db()`select app.clean_up_games() as deleted`);
  const accounts = await count("daily: deleting accounts", () => db()`select app.clean_up_accounts() as deleted`);
  const signIns = await orFailed("daily: deleting sign-in data", false, async () => {
    await db()`select app.clean_up_sign_ins()`;
    return true;
  });
  console.info(`daily: games deleted: ${games ?? "failed"}, accounts deleted: ${accounts ?? "failed"}`);
  return games !== null && accounts !== null && signIns;
}
