"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { SubmitButton, useSubmitOnce } from "@/components/SubmitButton";
import { TextField } from "@/components/TextField";
import { askForCode, type EmailStepState } from "./actions";

const notices = { failed: "failed", cant_send: "cantSend", too_soon: "tooSoon", email_hour: "emailHour", network: "network", daily: "daily" } as const;

export function EmailStep({ email, late }: { email: string; late?: boolean }) {
  const t = useTranslations("signIn");
  const [state, action, pending] = useActionState<EmailStepState, FormData>(askForCode, { email, error: null });
  const once = useSubmitOnce(pending);
  return (
    <>
      <h1 className="big" tabIndex={-1}>{t("emailHeading")}</h1>
      <p className="muted">{t("emailLede")}</p>
      {state.error && state.error !== "incomplete" ? <Notice tone="stop">{t(notices[state.error])}</Notice> : null}
      {late && !state.error ? <Notice tone="stop">{t("late")}</Notice> : null}
      <form id="email-form" action={action} onSubmit={once} noValidate>
        <TextField
          id="email"
          name="email"
          label={t("emailLabel")}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={state.email}
          error={state.error === "incomplete" ? t("incomplete") : null}
        />
      </form>
      <div className="push" />
      <SubmitButton form="email-form" pending={pending} pendingLabel={t("sending")}>{t("send")}</SubmitButton>
    </>
  );
}
