"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/Button";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { useFormAction } from "@/components/useFormAction";
import { deleteForGood, type DeleteState } from "../../actions";

/** The two ways out of the page that asks. `children` is what it says. */
export function DeleteForm({ game, cancel, children }: { game: string; cancel: string; children: ReactNode }) {
  const t = useTranslations("deleteGame");
  const { state, pending, form } = useFormAction<DeleteState>(deleteForGood, { failed: false }, () => ({ failed: true }));
  return (
    <>
      {state.failed ? <Notice tone="stop">{t("failed")}</Notice> : null}
      {children}
      <div className="push" />
      <form {...form}>
        <input type="hidden" name="game" value={game} />
        <SubmitButton variant="danger" pending={pending} pendingLabel={t("deleting")}>{t("delete")}</SubmitButton>
      </form>
      <ButtonLink variant="ghost" href={cancel}>{t("cancel")}</ButtonLink>
    </>
  );
}
