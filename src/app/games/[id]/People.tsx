"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { answerOr } from "@/components/answerOr";
import { CopyField } from "@/components/CopyField";
import { copyText } from "@/components/copyText";
import { Notice } from "@/components/Notice";
import { PersonName } from "@/components/PersonName";
import type { Person as StoredPerson } from "@/server/games";
import { markSent, newLink, remove } from "../actions";
import { PersonOptions } from "./PersonOptions";

/** How many must play for a game to work: with 2, each would know who gives them. */
const NEEDED = 3;

/** path: the address of a link nobody has used yet. */
export type Person = Omit<StoredPerson, "link"> & { link: (NonNullable<StoredPerson["link"]> & { path: string | null }) | null };

/** What just happened: to the game's list, or to one person, shown in their row. */
type News = {
  tone: "ok" | "stop";
  text: string | null;
  person?: string;
  /** A message that could be neither shared nor copied, to copy by hand. */
  message?: string;
  /** Said only while the person hasn't joined: after that, sending their link is no news. */
  untilJoined?: boolean;
};

type Props = {
  game: { id: string; name: string };
  people: Person[];
  /** What adding people just did, until something else is the news. */
  notice: string | null;
  /** The game's details, shown between the notice and the people. */
  children: ReactNode;
};

/** Who is in a game, how many play and have joined, and what the organizer can do for each person. */
export function People({ game, people, notice, children }: Props) {
  const t = useTranslations("game");
  const [news, setNews] = useState<News | null>(null);
  /** The person whose options are open, as they were when the organizer opened them. */
  const [chosen, setChosen] = useState<Person | null>(null);
  const [running, setRunning] = useState<"send" | "newLink" | "remove" | null>(null);
  const [, start] = useTransition();
  const busy = useRef(false);
  const focusNext = useRef<string | null>(null);
  const playing = people.filter((person) => person.plays).length;

  // Focus follows what changed once it is on the page: its button may be new, or gone.
  useEffect(() => {
    if (!focusNext.current) return;
    // Someone who joined meanwhile has no send button any more, only options.
    const next = document.getElementById(focusNext.current) ?? document.getElementById(focusNext.current.replace("send-", "options-"));
    if (!next) return;
    focusNext.current = null;
    next.focus();
  }, [news, people]);

  /** Runs one change at a time, and shows what it did. */
  function change(what: NonNullable<typeof running>, run: () => Promise<{ news: News | null; focus?: string } | null>) {
    if (busy.current) return;
    busy.current = true;
    setRunning(what);
    start(async () => {
      const done = await run();
      busy.current = false;
      start(() => {
        setRunning(null);
        if (!done) return;
        focusNext.current = done.focus ?? null;
        setNews(done.news);
        setChosen(null);
      });
    });
  }

  const failed: News = { tone: "stop", text: t("failed") };

  function send(event: FormEvent<HTMLFormElement>, person: Person) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { id, name } = person;
    const message = t("message", {
      name, organizer: people.find((one) => one.organizer)!.name, game: game.name, link: location.origin + person.link!.path,
    });
    change("send", async () => {
      const how = await hand(message);
      if (how === "closed") return null;
      const shown = how === "shown" ? { message } : {};
      const { result } = await answerOr({ result: "failed" }, markSent(form));
      const options = `options-${id}`;
      switch (result) {
        case "sent":
          return { news: { tone: "ok", text: how === "shared" ? t("shared") : how === "copied" ? t("copied", { name }) : null, person: id, untilJoined: true, ...shown }, focus: `send-${id}` };
        case "failed":
          return { news: { ...failed, person: id, ...shown } };
        case "replaced":
          return { news: { tone: "stop", text: t("sentOld"), person: id } };
        case "joined":
          return { news: { tone: "ok", text: t("sentOldJoined", { name }), person: id }, focus: options };
        case "gone":
          return { news: { tone: "stop", text: t("sentGone", { name }) }, focus: "playing" };
      }
    });
  }

  function replace(event: FormEvent<HTMLFormElement>, { id, name }: Person) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    change("newLink", async () => {
      const { result } = await answerOr({ result: "failed" }, newLink(form));
      switch (result) {
        case "made":
          return { news: { tone: "ok", text: t("newLinkMade", { name }), person: id }, focus: `send-${id}` };
        case "replaced":
          return { news: { tone: "ok", text: t("newLinkAlready", { name }), person: id }, focus: `send-${id}` };
        case "joined":
          return { news: { tone: "stop", text: t("newLinkJoined", { name }), person: id }, focus: `options-${id}` };
        case "gone":
          return { news: null, focus: "playing" };
        case "failed":
          return { news: failed };
      }
    });
  }

  function takeOut(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    change("remove", async () => {
      const answer = await answerOr({ failed: true }, remove(form));
      if ("failed" in answer) return { news: failed };
      return { news: answer.removed ? { tone: "ok", text: t("removed", { name: answer.removed }) } : null, focus: "playing" };
    });
  }

  const top = news && !news.person ? news : null;
  return (
    <>
      {top?.text ? <Notice tone={top.tone}>{top.text}</Notice> : null}
      {notice && !news && !chosen ? <Notice tone="ok">{notice}</Notice> : null}
      {children}
      <div className="facts">
        <h2 className="big" id="playing" tabIndex={-1}>{t("playing", { count: playing })}</h2>
        {playing < NEEDED ? <p className="muted">{t("needed", { needed: NEEDED })}</p> : null}
        <Joined links={people.flatMap((person) => person.link ?? [])} />
      </div>
      <ul className="people">
        {people.map((person) => (
          <li key={person.id}>
            <PersonName initial={[...person.name][0]!} name={person.organizer ? t("you", { name: person.name }) : person.name}
              href={!person.plays ? null : person.organizer ? `/games/${game.id}/profile` : `/games/${game.id}/people/${person.id}`}>
              {standing(person)}
            </PersonName>
            {person.link?.path ? (
              <form onSubmit={(event) => send(event, person)}>
                <PersonFields game={game.id} person={person} />
                <button id={`send-${person.id}`} className="link" type="submit" aria-label={t("sendTo", { name: person.name })} aria-disabled={running ? true : undefined}>
                  {t("send")}
                </button>
              </form>
            ) : null}
            {person.link ? (
              <button id={`options-${person.id}`} className="ib" type="button" aria-haspopup="dialog" aria-label={t("options", { name: person.name })}
                onClick={() => { if (!busy.current) setChosen(person); }}>
                ⋯
              </button>
            ) : null}
            {news?.person === person.id && !(news.untilJoined && person.link?.used) ? <RowNews news={news} name={person.name} /> : null}
          </li>
        ))}
      </ul>
      {chosen ? (
        <PersonOptions person={chosen} standing={standing(chosen)} running={running} onClose={() => setChosen(null)}
          fields={<PersonFields game={game.id} person={chosen} />} onNewLink={(event) => replace(event, chosen)} onRemove={takeOut} />
      ) : null}
    </>
  );

  function standing({ organizer, plays, link }: Person): string {
    if (organizer) return plays ? t("organizesAndPlays") : t("organizesOnly");
    return link?.used ? t("linkUsed") : link?.sent ? t("linkSent") : t("linkUnsent");
  }
}

/** How many of the invited have joined, if anyone was invited. */
function Joined({ links }: { links: NonNullable<Person["link"]>[] }) {
  const t = useTranslations("game");
  const joined = links.filter((link) => link.used).length;
  if (!links.length) return null;
  return <p className="muted">{joined === 0 ? t("joinedNone") : joined === links.length ? t("joinedAll") : t("joinedSome", { joined, count: links.length })}</p>;
}

/** Hands a message over: to the share menu, else to the clipboard, else to the page. */
async function hand(message: string): Promise<"shared" | "closed" | "copied" | "shown"> {
  if (navigator.share) {
    try {
      await navigator.share({ text: message });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "closed";
    }
  }
  return (await copyText(message)) ? "copied" : "shown";
}

/** What a change to a person is about: them, and their link as the organizer saw it. */
function PersonFields({ game, person }: { game: string; person: Person }) {
  return (
    <>
      <input type="hidden" name="game" value={game} />
      <input type="hidden" name="person" value={person.id} />
      <input type="hidden" name="link" value={person.link!.id} />
      <input type="hidden" name="used" value={String(person.link!.used)} />
    </>
  );
}

function RowNews({ news, name }: { news: News; name: string }) {
  const t = useTranslations("game");
  return (
    <div className="news">
      {news.text ? <p className={news.tone} role={news.tone === "stop" ? "alert" : "status"}>{news.text}</p> : null}
      {news.message ? <CopyField id="message" label={t("copyByHand", { name })} text={news.message} /> : null}
    </div>
  );
}
