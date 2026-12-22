/**
 * Logs that the app itself failed at a step, with the error's code and message. A database
 * error's other details can hold the values that caused it, such as people's names or emails.
 */
export function logFailure(step: string, error: unknown, log: (message: string) => void = console.error) {
  const { code } = (error ?? {}) as { code?: string };
  log(`${step} failed: ${code ? `${code} ` : ""}${error instanceof Error ? error.message : String(error)}`);
}
