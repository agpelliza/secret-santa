import type { CodeStepState, EmailStepState } from "./actions";

type Notice = NonNullable<CodeStepState["notice"]> | Exclude<NonNullable<EmailStepState["error"]>, "incomplete">;

/** The signIn message for each notice either step shows above its form. */
export const noticeKey = {
  resent: "resent",
  unsure: "unsure",
  failed: "failed",
  cant_send: "cantSend",
  too_soon: "tooSoon",
  email_hour: "emailHour",
  network: "network",
  daily: "daily",
} as const satisfies Record<Notice, string>;

/** The signIn message for each code-step error except "wrong", which has a count. */
export const codeErrorKey = {
  late: "late",
  used_up: "usedUp",
  expired: "expired",
  not_six: "notSix",
  network: "network",
  cant_check: "cantCheck",
  failed: "failed",
  accepted_failed: "acceptedFailed",
} as const satisfies Record<Exclude<NonNullable<CodeStepState["error"]>, "wrong">, string>;
