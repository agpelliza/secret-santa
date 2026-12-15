"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { CodeField } from "@/components/TextField";
import { checkCodeAction, type CodeStepState } from "./actions";

export function CodeStep({ email }: { email: string }) {
  const t = useTranslations("signIn");
  const [state, action] = useActionState<CodeStepState, FormData>(checkCodeAction, { error: null });
  const error =
    state.error === "wrong" ? t("wrong", { left: state.triesLeft ?? 0 })
    : state.error === "late" ? t("late")
    : state.error === "cant_check" ? t("cantCheck")
    : null;
  return (
    <>
      <h1 className="big" tabIndex={-1}>{t("codeHeading")}</h1>
      <p className="muted">{t.rich("codeLede", { email, b: (chunks) => <b>{chunks}</b> })}</p>
      <form id="code-form" action={action} noValidate>
        <CodeField id="code" name="code" label={t("codeLabel")} error={error} />
      </form>
      <div className="push" />
      <Button form="code-form">{t("enter")}</Button>
    </>
  );
}
