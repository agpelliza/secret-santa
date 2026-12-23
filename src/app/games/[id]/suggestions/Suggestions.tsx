"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { SubmitButton } from "@/components/SubmitButton";
import { useFocusOnError } from "@/components/useFocusOnError";
import { useFormAction } from "@/components/useFormAction";
import { textIn } from "@/domain/game-form";
import { listOf } from "@/domain/names";
import type { Suggestion } from "@/server/exclusions";
import { changeSuggestions, type SuggestionsState } from "../../actions";

type Props = { game: string; /** What the pairs are for. */ help: string; players: { id: string; name: string }[]; suggestions: Suggestion[] };

/** Suggests a pair, and lists those already suggested, each with a way to take it back. With fewer than two players there is nothing to choose. */
export function Suggestions({ game, help, players, suggestions }: Props) {
  const t = useTranslations("suggestions");
  const { state, pending, sent, form: sending } = useFormAction<SuggestionsState>(
    changeSuggestions,
    { one: "", other: "", undo: "", result: null },
    (form) => ({ one: textIn(form, "one"), other: textIn(form, "other"), undo: textIn(form, "undo"), result: "failed" }),
  );
  const form = useFocusOnError(state);
  const { result } = state;
  const tooFew = players.length < 2;
  const done = result === "added" || result === "already";
  const error = result === "missing" || result === "same" ? t(result) : null;

  /** A pair's names as they are now, or null if someone left since. */
  function pair({ one, other }: { one: string; other: string }): string | null {
    const [first, second] = [one, other].map((id) => players.find((player) => player.id === id)?.name);
    return first && second ? listOf([first, second]) : null;
  }

  // Once a pair is in, the fields are ready for another one.
  useEffect(() => {
    if (done) for (const field of form.current?.querySelectorAll("select") ?? []) field.value = "";
  }, [state, done, form]);

  // A pair that was taken back goes with its button, and the whole form when too few people
  // are left, so focus moves on once they are gone.
  const moved = useRef<SuggestionsState | null>(null);
  useEffect(() => {
    const gone = result === "taken" ? !suggestions.some(({ id }) => id === state.undo) : result === "gone" && tooFew;
    if (!gone || moved.current === state) return;
    moved.current = state;
    (document.getElementById("pairs") ?? document.querySelector<HTMLElement>("h1"))?.focus();
  }, [state, result, suggestions, tooFew]);

  const names = done ? pair(state) : null;
  const news = names ? t(result === "added" ? "added" : "already", { pair: names }) : result === "taken" ? t("taken") : null;
  const select = (name: "one" | "other") => (
    <div className="field">
      <label htmlFor={name}>{t(name)}</label>
      <select id={name} name={name} defaultValue={done ? "" : state[name]} aria-invalid={error ? true : undefined} aria-describedby={error ? "pair-err" : undefined}>
        <option value="">{t("choose")}</option>
        {players.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}
      </select>
    </div>
  );
  const refused = result === "failed" || result === "gone" ? <Notice tone="stop">{t(result)}</Notice> : null;
  if (tooFew) return <>{refused}<EmptyState>{t("tooFew")}</EmptyState></>;
  return (
    <>
      {refused}
      {news ? <Notice tone="ok">{news}</Notice> : null}
      <p>{help}</p>
      <form className="form" ref={form} {...sending}>
        <input type="hidden" name="game" value={game} />
        {select("one")}
        {select("other")}
        {error ? <p className="err" id="pair-err" role="alert">{error}</p> : null}
        <SubmitButton pending={pending} pendingLabel={sent?.has("one") ? t("suggesting") : undefined}>{t("suggest")}</SubmitButton>
      </form>
      {suggestions.length ? (
        <>
          <h2 className="big" id="pairs" tabIndex={-1}>{t("yours")}</h2>
          <ul className="pairs">
            {suggestions.map((suggestion) => (
              <li key={suggestion.id}>
                <span>{pair(suggestion)}</span>
                <form {...sending}>
                  <input type="hidden" name="game" value={game} />
                  <input type="hidden" name="undo" value={suggestion.id} />
                  <SubmitButton variant="link" pending={pending} pendingLabel={sent?.get("undo") === suggestion.id ? t("undoing") : undefined}
                    aria-label={t("undoPair", { pair: pair(suggestion) ?? "" })}>
                    {t("undo")}
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
