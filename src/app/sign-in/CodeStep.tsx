"use client";

import { useActionState, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { FormSubmit, SubmitButton, useSubmitOnce } from "@/components/SubmitButton";
import { CodeField } from "@/components/TextField";
import { noticeKey, codeErrorKey } from "./messages";
import { codeStepAction, useOtherEmail, type CodeStepState } from "./actions";

export function CodeStep({ email, unsure = false }: { email: string; unsure?: boolean }) {
  const t = useTranslations("signIn");
  const [state, action, pending] = useActionState<CodeStepState, FormData>(codeStepAction, { error: null, notice: unsure ? "unsure" : null });
  const [intent, setIntent] = useState<"check" | "resend">("check");
  const once = useSubmitOnce(pending);
  const submitting = (next: "check" | "resend") => (event: FormEvent) => {
    once(event);
    if (!event.defaultPrevented) setIntent(next);
  };
  const error =
    state.error === "wrong" ? t("wrong", { left: state.triesLeft ?? 0 })
    : state.error ? t(codeErrorKey[state.error])
    : null;
  return (
    <>
      <h1 className="big" tabIndex={-1}>{t("codeHeading")}</h1>
      <p className="muted">{t.rich("codeLede", { email, b: (chunks) => <b>{chunks}</b> })}</p>
      {state.notice ? <Notice tone={state.notice === "resent" ? "ok" : "stop"}>{t(noticeKey[state.notice])}</Notice> : null}
      <form id="code-form" action={action} onSubmit={submitting("check")} noValidate>
        <input type="hidden" name="intent" value="check" />
        <CodeField id="code" name="code" label={t("codeLabel")} error={error} />
      </form>
      <div className="row">
        <form action={action} onSubmit={submitting("resend")}>
          <input type="hidden" name="intent" value="resend" />
          <SubmitButton variant="link" pending={pending} pendingLabel={intent === "resend" ? t("sending") : undefined}>{t("another")}</SubmitButton>
        </form>
        <form action={useOtherEmail}>
          <FormSubmit variant="link">{t("otherEmail")}</FormSubmit>
        </form>
      </div>
      <div className="push" />
      <SubmitButton form="code-form" pending={pending} pendingLabel={intent === "check" ? t("checking") : undefined}>{t("enter")}</SubmitButton>
    </>
  );
}
