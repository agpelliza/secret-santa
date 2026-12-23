"use client";

import { useLayoutEffect, useRef, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { SubmitButton } from "@/components/SubmitButton";
import type { Person } from "./People";

type Props = {
  person: Person;
  /** Whether the game is drawn: then nobody can be removed, and a new link shows who they give to. */
  drawn: boolean;
  /** Where their link stands, in words. */
  standing: string;
  /** Hidden fields that say who and what the changes are about. */
  fields: ReactNode;
  running: "send" | "newLink" | "remove" | null;
  onNewLink: (event: FormEvent<HTMLFormElement>) => void;
  onRemove: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
};

/**
 * What the organizer can do about a person, in the native modal dialog: it traps focus,
 * closes on Escape and gives focus back to the button that opened it.
 */
export function PersonOptions({ person, drawn, standing, fields, running, onNewLink, onRemove, onClose }: Props) {
  const t = useTranslations("game");
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // A layout effect, so that it closes before it leaves the page: that gives focus back.
  useLayoutEffect(() => {
    const opened = dialog.current!;
    opened.showModal();
    title.current!.focus();
    return () => opened.close();
  }, []);
  const pending = running !== null;
  // In development React opens it, closes it and opens it again: that close is no news.
  const closed = () => { if (!dialog.current?.open) onClose(); };
  return (
    <dialog ref={dialog} className="dialog" aria-labelledby="options-title" onClose={closed}>
      <h2 className="big wrap" id="options-title" tabIndex={-1} ref={title}>{person.name}</h2>
      <p className="muted">{standing}</p>
      <form className="choice" onSubmit={onNewLink}>
        {fields}
        <SubmitButton variant="ghost" pending={pending} pendingLabel={running === "newLink" ? t("makingLink") : undefined} aria-describedby="new-link-help">{t("newLink")}</SubmitButton>
        <p className="muted wrap" id="new-link-help">{person.link!.used ? t("newLinkHelpUsed") : t("newLinkHelp")}{drawn ? ` ${t("newLinkHelpDrawn", { name: person.name })}` : ""}</p>
      </form>
      {drawn ? null : (
        <form className="choice" onSubmit={onRemove}>
          {fields}
          <SubmitButton variant="danger" pending={pending} pendingLabel={running === "remove" ? t("removing") : undefined} aria-describedby="remove-help">{t("remove")}</SubmitButton>
          <p className="muted" id="remove-help">{t("removeHelp")}</p>
        </form>
      )}
      <button type="button" className="btn ghost" onClick={() => dialog.current!.close()}>{t("cancel")}</button>
    </dialog>
  );
}
