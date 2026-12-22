import { unstable_rethrow } from "next/navigation";
import { logFailure } from "./log";

/** Runs a step; if the app itself fails (not a redirect or a missing page), logs it and answers `failed`. */
export async function orFailed<T>(step: string, failed: T, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    unstable_rethrow(error);
    logFailure(step, error);
    return failed;
  }
}
