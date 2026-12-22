"use client";

import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { useFocusOnError } from "@/components/useFocusOnError";
import { useFormAction } from "@/components/useFormAction";
import { choose, type ChoiceState } from "./actions";

type Props = {
  home: string;
  people: { id: string; name: string; marked: boolean; suggested: boolean }[];
  /** What it says beside someone the organizer suggested. */
  suggestedBy: string;
};

/** The people a person can mark. It sends everyone it lists, since saving decides about them and nobody else. */
export function ChoiceForm({ home, people, suggestedBy }: Props) {
  const t = useTranslations("choice");
  const { state, pending, form: sending } = useFormAction<ChoiceState>(choose, { sent: null, problem: null }, () => ({ sent: null, problem: "failed" }));
  const form = useFocusOnError(state);
  const { sent, problem } = state;
  const everyone = problem === "everyone";
  return (
    <>
      {problem === "failed" ? <Notice tone="stop">{t("failed")}</Notice> : null}
      <form id="choice-form" ref={form} {...sending}>
        <input type="hidden" name="home" value={home} />
        <fieldset aria-describedby={everyone ? "choice-err" : undefined}>
          <legend>{t("mark")}</legend>
          {people.map(({ id, name, marked, suggested }) => (
            <div key={id}>
              <input type="hidden" name="listed" value={id} />
              <label className="check">
                <input type="checkbox" name="marked" value={id} defaultChecked={sent?.listed.includes(id) ? sent.marked.includes(id) : marked}
                  aria-invalid={everyone || undefined} onClick={(event) => pending && event.preventDefault()} />
                <span className="wrap">{name}{suggested ? <small className="muted">{suggestedBy}</small> : null}</span>
              </label>
            </div>
          ))}
          {everyone ? <p className="err" id="choice-err" role="alert">{t("everyone")}</p> : null}
        </fieldset>
      </form>
      <div className="push" />
      <SubmitButton form="choice-form" pending={pending} pendingLabel={t("saving")}>{t("save")}</SubmitButton>
    </>
  );
}
