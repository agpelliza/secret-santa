"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/Button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Notice } from "@/components/Notice";
import { signOut, type SignOutState } from "./actions";

export function SignOut() {
  const t = useTranslations("account");
  const [state, action] = useActionState<SignOutState, FormData>(signOut, { failed: false });
  return (
    <>
      {state.failed ? <Notice tone="stop">{t("failed")}</Notice> : null}
      <div className="push" />
      <form action={action}>
        <input type="hidden" name="devices" value="this" />
        <Button variant="ghost">{t("signOut")}</Button>
      </form>
      <ConfirmDialog
        trigger={t("signOutEverywhere")}
        title={t("confirmTitle")}
        description={t("confirmDescription")}
        confirm={t("confirm")}
        cancel={t("cancel")}
        action={action}
        fields={{ devices: "all" }}
        closeOn={state.failed ? state : null}
      />
    </>
  );
}
