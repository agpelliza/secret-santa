"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { useFocusOnError } from "@/components/useFocusOnError";
import { useFormAction } from "@/components/useFormAction";
import { textIn } from "@/domain/game-form";
import { checkList, isListTooLong, type ListProblem } from "@/domain/names";
import { add, type AddState } from "../../../actions";

/** The people message for each reason a list can't be added. */
const errorKey = {
  list_long: "listLong",
  none: "none",
  name_long: "nameLong",
  repeated: "repeated",
  full: "full",
  over: "over",
} as const satisfies Record<ListProblem, string>;

/** How long after the last key the preview changes, so a screen reader isn't interrupted at each letter. */
const PAUSE_MS = 300;

/** Adds people by name: one, or a pasted list, showing who it understood first. */
export function AddPeople({ game, taken }: { game: string; taken: string[] }) {
  const t = useTranslations("people");
  const format = useFormatter();
  const { state, pending, form: sending } = useFormAction<AddState>(add, { list: "", error: null }, (sent) => ({ list: textIn(sent, "list"), error: null, failed: true }));
  const field = useRef<HTMLTextAreaElement>(null);
  const [typed, setTyped] = useState("");
  const [list, setList] = useState("");
  // Set when the browser itself stops a list too long to send.
  const [tooLong, setTooLong] = useState<object | null>(null);
  const form = useFocusOnError(tooLong ?? state);

  // What the field holds without a key pressed here: written before the page finished
  // loading, or brought back by an answer.
  useEffect(() => setTyped(field.current!.value), [state]);

  useEffect(() => {
    const timer = setTimeout(() => setList(typed), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  const check = checkList(list, taken);
  const problem = tooLong ? "list_long" : state.error;
  const error = problem && t(errorKey[problem], { left: state.left ?? 0 });

  function submit(event: FormEvent<HTMLFormElement>) {
    // Next.js refuses a very large request before the action runs, which would lose the list.
    if (isListTooLong(field.current!.value)) {
      event.preventDefault();
      return setTooLong({});
    }
    setTooLong(null);
    sending.onSubmit(event);
  }

  return (
    <>
      {state.failed && !tooLong ? <Notice tone="stop">{t("failed")}</Notice> : null}
      <form id="people-form" className="form" ref={form} action={sending.action} onSubmit={submit} noValidate>
        <input type="hidden" name="game" value={game} />
        <div className="field">
          <label htmlFor="list">{t("label")}</label>
          <p className="muted" id="list-help">{t("help")}</p>
          <textarea
            id="list"
            name="list"
            ref={field}
            readOnly={pending}
            autoComplete="off"
            defaultValue={state.list}
            onChange={(event) => setTyped(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "list-err list-help" : "list-help"}
          />
          {error ? <p className="err" id="list-err" role="alert">{error}</p> : null}
        </div>
        <p className="muted" role="status">
          {check.ok ? t("preview", { count: check.names.length, names: format.list(check.names) }) : null}
          {check.ok && check.skipped ? ` ${t("skipped", { count: check.skipped })}` : null}
        </p>
      </form>
      <div className="push" />
      <SubmitButton form="people-form" pending={pending} pendingLabel={t("adding")}>{t("add")}</SubmitButton>
    </>
  );
}
