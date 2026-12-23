"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { LeftOut } from "../LeftOut";
import { useDraw } from "../useDraw";

/** Draws a game with the organizer's own list. children: what the page says about it. */
export function OwnListForm({ game, children }: { game: string; children: ReactNode }) {
  const t = useTranslations("draw");
  const { state: { refusal, failed }, pending, form } = useDraw();
  return (
    <>
      {failed ? <Notice tone="stop">{t("failed")}</Notice> : null}
      {refusal ? <><Notice tone="stop">{t("cant.list")}</Notice><LeftOut left={refusal.left} /></> : null}
      {children}
      <p><b>{t("final")}</b></p>
      <div className="push" />
      <form {...form}>
        <input type="hidden" name="game" value={game} />
        <input type="hidden" name="own" value="yes" />
        <SubmitButton pending={pending} pendingLabel={t("drawing")}>{t("own")}</SubmitButton>
      </form>
    </>
  );
}
