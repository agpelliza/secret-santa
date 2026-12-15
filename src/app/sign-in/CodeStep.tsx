"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { CodeField } from "@/components/TextField";
import { codeStepAction, useOtherEmail, type CodeStepState } from "./actions";

const notices = { cant_send: "cantSend", too_soon: "tooSoon", email_hour: "emailHour", network: "network", daily: "daily" } as const;

export function CodeStep({ email, unsure = false }: { email: string; unsure?: boolean }) {
  const t = useTranslations("signIn");
  const [state, action] = useActionState<CodeStepState, FormData>(codeStepAction, { error: null, notice: unsure ? "unsure" : null });
  const error =
    state.error === "wrong" ? t("wrong", { left: state.triesLeft ?? 0 })
    : state.error === "late" ? t("late")
    : state.error === "used_up" ? t("usedUp")
    : state.error === "expired" ? t("expired")
    : state.error === "not_six" ? t("notSix")
    : state.error === "network" ? t("network")
    : state.error === "cant_check" ? t("cantCheck")
    : null;
  return (
    <>
      <h1 className="big" tabIndex={-1}>{t("codeHeading")}</h1>
      <p className="muted">{t.rich("codeLede", { email, b: (chunks) => <b>{chunks}</b> })}</p>
      {state.notice === "resent" ? <Notice tone="ok">{t("resent")}</Notice> : null}
      {state.notice === "unsure" ? <Notice tone="stop">{t("unsure")}</Notice> : null}
      {state.notice && state.notice !== "resent" && state.notice !== "unsure" ? <Notice tone="stop">{t(notices[state.notice])}</Notice> : null}
      <form id="code-form" action={action} noValidate>
        <input type="hidden" name="intent" value="check" />
        <CodeField id="code" name="code" label={t("codeLabel")} error={error} />
      </form>
      <div className="row">
        <form action={action}>
          <input type="hidden" name="intent" value="resend" />
          <Button variant="link">{t("another")}</Button>
        </form>
        <form action={useOtherEmail}>
          <Button variant="link">{t("otherEmail")}</Button>
        </form>
      </div>
      <div className="push" />
      <Button form="code-form">{t("enter")}</Button>
    </>
  );
}
