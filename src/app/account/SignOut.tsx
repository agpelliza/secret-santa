"use client";

import { useActionState, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Notice } from "@/components/Notice";
import { SubmitButton, useSubmitOnce } from "@/components/SubmitButton";
import { signOut, type SignOutState } from "./actions";

export function SignOut() {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState<SignOutState, FormData>(signOut, { failed: false });
  const [devices, setDevices] = useState<"this" | "all">("this");
  const once = useSubmitOnce(pending);
  const submitting = (next: "this" | "all") => (event: FormEvent) => {
    once(event);
    if (!event.defaultPrevented) setDevices(next);
  };
  return (
    <>
      {state.failed ? <Notice tone="stop">{t("failed")}</Notice> : null}
      <div className="push" />
      <form action={action} onSubmit={submitting("this")}>
        <input type="hidden" name="devices" value="this" />
        <SubmitButton variant="ghost" pending={pending} pendingLabel={devices === "this" ? t("signingOut") : undefined}>{t("signOut")}</SubmitButton>
      </form>
      <ConfirmDialog
        trigger={t("signOutEverywhere")}
        title={t("confirmTitle")}
        description={t("confirmDescription")}
        confirm={t("confirm")}
        cancel={t("cancel")}
        action={action}
        onSubmit={submitting("all")}
        pending={pending && devices === "all"}
        pendingLabel={t("signingOut")}
        fields={{ devices: "all" }}
        closeOn={state.failed ? state : null}
      />
    </>
  );
}
