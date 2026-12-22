/**
 * Logs a step that failed with its error's code and message. A database error's other
 * details can hold the values that caused it, such as people's names.
 */
export function logFailure(step: string, error: unknown) {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  console.error(`${step} failed:`, code ?? "", message ?? "");
}
