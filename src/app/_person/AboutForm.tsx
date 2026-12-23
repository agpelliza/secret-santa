"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { useFocusOnError } from "@/components/useFocusOnError";
import { useFormAction } from "@/components/useFormAction";
import { textIn } from "@/domain/game-form";
import { length } from "@/domain/names";
import { ABOUT_MAX } from "@/domain/profile";
import { writeAbout, type AboutState } from "./actions";

/** What fits in a request: Next.js refuses more than 1 MB before the action runs, which would lose the text. */
const SENDABLE_BYTES = 1_000_000;

/** The form for a person's text about themselves. */
export function AboutForm({ home, about }: { home: string; about: string }) {
  const t = useTranslations("profile");
  const { state, pending, form: sending } = useFormAction<AboutState>(writeAbout, { typed: about, length: null }, (sent) => ({ typed: textIn(sent, "about"), length: null, failed: true }));
  const field = useRef<HTMLTextAreaElement>(null);
  /** Set when the browser itself stops a text too long to send. */
  const [stopped, setStopped] = useState<{ length: number } | null>(null);
  const form = useFocusOnError(stopped ?? state);
  const tooLong = (stopped ?? state).length;

  function submit(event: FormEvent<HTMLFormElement>) {
    const text = field.current!.value;
    // A browser sends each line break as two characters.
    if (new Blob([text.replace(/\n/g, "\r\n")]).size > SENDABLE_BYTES) {
      event.preventDefault();
      return setStopped({ length: length(text) });
    }
    setStopped(null);
    sending.onSubmit(event);
  }

  return (
    <>
      {state.failed && !stopped ? <Notice tone="stop">{t("failed")}</Notice> : null}
      <p className="muted">{t("readers")}</p>
      <form id="about-form" className="form" ref={form} action={sending.action} onSubmit={submit} noValidate>
        <input type="hidden" name="home" value={home} />
        <div className="field">
          <label htmlFor="about">{t("aboutLabel")}</label>
          <p className="muted" id="about-help">{t("aboutLimit", { max: ABOUT_MAX })}</p>
          <textarea id="about" name="about" className="tall" ref={field} readOnly={pending} defaultValue={state.typed}
            aria-invalid={tooLong ? true : undefined} aria-describedby={tooLong ? "about-err about-help" : "about-help"} />
          {tooLong ? <p className="err" id="about-err" role="alert">{t("aboutLong", { max: ABOUT_MAX, length: tooLong })}</p> : null}
        </div>
      </form>
      <div className="push" />
      <SubmitButton form="about-form" pending={pending} pendingLabel={t("saving")}>{t("save")}</SubmitButton>
    </>
  );
}
