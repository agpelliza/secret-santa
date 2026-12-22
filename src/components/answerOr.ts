import { unstable_rethrow } from "next/navigation";

/**
 * What a server action answers, or `failed` when its request gets no answer, as when the
 * phone loses its connection. Left alone, that would replace the page with the error
 * screen. A redirect or a missing page goes through: the browser is leaving this page.
 */
export async function answerOr<T>(failed: NoInfer<T>, answer: Promise<T>): Promise<T> {
  try {
    return await answer;
  } catch (error) {
    unstable_rethrow(error);
    return failed;
  }
}
