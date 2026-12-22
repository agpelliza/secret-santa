"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { Notice } from "@/components/Notice";
import { useSubmitOnce } from "@/components/SubmitButton";
import type { Person } from "@/server/games";
import { remove, type RemoveState } from "../actions";

/** How many must play for a game to work: with 2, each would know who gives them. */
const NEEDED = 3;

type Props = {
  game: string;
  people: Person[];
  /** What just happened, until someone is removed and that is the news. */
  notice: string | null;
  /** The game's details, shown between the notice and the people. */
  children: ReactNode;
};

/** Who is in a game and how many play, with a button to remove each person but the organizer. */
export function People({ game, people, notice, children }: Props) {
  const t = useTranslations("game");
  const [state, send, pending] = useActionState<RemoveState, FormData>(remove, null);
  const once = useSubmitOnce(pending);
  const heading = useRef<HTMLHeadingElement>(null);
  const playing = people.filter((person) => person.plays).length;

  useEffect(() => {
    // The button that had focus is gone with its person.
    if (state && "removed" in state) heading.current?.focus();
  }, [state]);

  const news = !state ? notice : "removed" in state && state.removed ? t("removed", { name: state.removed }) : null;
  return (
    <>
      {state && "failed" in state ? <Notice tone="stop">{t("failed")}</Notice> : null}
      {news ? <Notice tone="ok">{news}</Notice> : null}
      {children}
      <div className="facts">
        <h2 className="big" tabIndex={-1} ref={heading}>{t("playing", { count: playing })}</h2>
        {playing < NEEDED ? <p className="muted">{t("needed", { needed: NEEDED })}</p> : null}
      </div>
      <form action={send} onSubmit={once}>
        <input type="hidden" name="game" value={game} />
        <ul className="people">
          {people.map((person) => (
            <li key={person.id}>
              <span className="av" aria-hidden="true">{[...person.name][0]}</span>
              <span className="grow">
                <b>{person.organizer ? t("you", { name: person.name }) : person.name}</b>
                {person.organizer ? <span className="muted">{person.plays ? t("organizesAndPlays") : t("organizesOnly")}</span> : null}
              </span>
              {person.organizer ? null : <RemoveButton person={person} label={t("remove", { name: person.name })} />}
            </li>
          ))}
        </ul>
      </form>
    </>
  );
}

function RemoveButton({ person, label }: { person: Person; label: string }) {
  const { pending, data } = useFormStatus();
  const removing = pending && data?.get("person") === person.id;
  return (
    <button className="ib" type="submit" name="person" value={person.id} aria-label={label} aria-disabled={removing || undefined} aria-busy={removing || undefined}>
      {removing ? "…" : "✕"}
    </button>
  );
}
