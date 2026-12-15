"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { TextField } from "@/components/TextField";
import { askForCode, type EmailStepState } from "./actions";

const notices = { cant_send: "cantSend", too_soon: "tooSoon", email_hour: "emailHour", network: "network", daily: "daily" } as const;

export function EmailStep({ email, late }: { email: string; late?: boolean }) {
  const t = useTranslations("signIn");
  const [state, action] = useActionState<EmailStepState, FormData>(askForCode, { email, error: null });
  return (
    <>
      <h1 className="big" tabIndex={-1}>{t("emailHeading")}</h1>
      <p className="muted">{t("emailLede")}</p>
      {state.error && state.error !== "incomplete" ? <Notice tone="stop">{t(notices[state.error])}</Notice> : null}
      {late && !state.error ? <Notice tone="stop">{t("late")}</Notice> : null}
      <form id="email-form" action={action} noValidate>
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
      <Button form="email-form">{t("send")}</Button>
    </>
  );
}
