"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/Button";
import { HandOver } from "@/components/HandOver";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { Ways } from "@/components/Ways";
import type { Refusal } from "./actions";
import { LeftOut } from "./LeftOut";
import { useDraw } from "./useDraw";

type Props = {
  game: { id: string; name: string };
  /** Whether the organizer plays, and so chose too. */
  plays: boolean;
  /** What the page says before drawing. */
  children: ReactNode;
};

/** Draws a game with what everyone chose or, when it can't be done, says why and what the organizer can do. */
export function DrawForm({ game, plays, children }: Props) {
  const t = useTranslations("draw");
  const { state: { refusal, failed }, pending, form } = useDraw();
  return (
    <>
      {failed ? <Notice tone="stop">{t("failed")}</Notice> : null}
      {refusal ? <Refused game={game} plays={plays} refusal={refusal} /> : children}
      <p><b>{t("final")}</b></p>
      <div className="push" />
      <form {...form}>
        <input type="hidden" name="game" value={game.id} />
        <SubmitButton pending={pending} pendingLabel={t("drawing")}>{refusal ? t("again") : t("draw")}</SubmitButton>
      </form>
    </>
  );
}

function Refused({ game, plays, refusal: { why, left } }: { game: Props["game"]; plays: boolean; refusal: Refusal }) {
  const t = useTranslations("draw");
  const tWays = useTranslations();
  const home = `/games/${game.id}`;
  return (
    <>
      <Notice tone="stop">{t(`cant.${why}`)}</Notice>
      <LeftOut left={left} before={why === "still"} />
      {why === "everyone" ? <p className="muted">{t("cause", { count: left.names.length })}</p> : null}
      {/* What the others chose has a part in it, so they can help. */}
      {why === "everyone" || why === "still" ? (
        <section className="stack">
          <h2 className="big">{t("review")}</h2>
          <p>{t("reviewHelp")}</p>
          <HandOver label={t("ask")} message={t("askMessage", { game: game.name })} />
        </section>
      ) : null}
      <Ways ways={[
        ...(plays ? [{ href: `${home}/choice`, label: tWays("choice.title") }] : []),
        { href: `${home}/suggestions`, label: tWays("suggestions.title") },
      ]} />
      <section className="stack">
        <h2 className="big">{t("decide")}</h2>
        <p>{t("decideHelp")}</p>
        <ButtonLink variant="ghost" href={`${home}/draw/own`}>{t("own")}</ButtonLink>
      </section>
    </>
  );
}
