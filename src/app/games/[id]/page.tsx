import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { GameFacts } from "@/components/GameFacts";
import { Header } from "@/components/Header";
import { Ways } from "@/components/Ways";
import { PEOPLE_MAX, PLAYERS_MIN } from "@/domain/names";
import { linkToken } from "@/server/link-token";
import { AfterDraw } from "./AfterDraw";
import { People, type Person } from "./People";
import { requireGame } from "./requireGame";

type Query = Record<string, string | string[] | undefined>;
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Query> };

export default async function GamePage({ params, searchParams }: Props) {
  const game = await requireGame(params);
  const t = await getTranslations("game");
  const tWays = await getTranslations();
  const home = `/games/${game.id}`;
  const plays = game.people.some((person) => person.organizer && person.plays);
  const ready = game.people.filter((person) => person.plays).length >= PLAYERS_MIN;
  // The browser needs each unused link before the tap: it may share or copy only right after one.
  const people = game.people.map((person): Person => ({
    ...person,
    link: person.link && { ...person.link, path: person.link.used ? null : `/join/${linkToken(person.link.id)}` },
  }));
  return (
    <div className="screen">
      <Header title={game.name} main back={{ label: t("back"), href: "/games" }} action={{ label: t("edit"), href: `${home}/edit` }} />
      <main>
        <People game={{ id: game.id, name: game.name, drawn: game.drawn }} people={people} notice={await justDone(await searchParams, game.drawn)}>
          {game.drawn ? <AfterDraw game={game} plays={plays} /> : null}
          <GameFacts game={game} />
        </People>
        <Ways ways={[
          ...(plays ? [{ href: `${home}/profile`, label: tWays("profile.title") }] : []),
          ...(plays && !game.drawn ? [{ href: `${home}/choice`, label: tWays("choice.title") }] : []),
          ...(game.drawn ? [] : [{ href: `${home}/suggestions`, label: tWays("suggestions.title") }]),
        ]} />
        {game.drawn ? null : (
          <>
            <div className="push" />
            {ready ? <ButtonLink href={`${home}/draw`}>{t("draw")}</ButtonLink> : null}
            <ButtonLink variant={ready ? "ghost" : "primary"} href={`${home}/people/new`}>{t("add")}</ButtonLink>
          </>
        )}
      </main>
    </div>
  );
}

/**
 * What was just done: the draw (?drawn), a saved choice (?saved=choice), or added people and
 * their counts (?added=4&skipped=1); or that the draw came before a change (?closed).
 */
async function justDone(query: Query, drawn: boolean): Promise<{ tone: "ok" | "stop"; text: string } | null> {
  const ok = (text: string) => ({ tone: "ok", text }) as const;
  if (drawn && "drawn" in query) return ok((await getTranslations("game"))("justDrawn"));
  if (drawn && "closed" in query) return { tone: "stop", text: (await getTranslations("game"))("closed") };
  if (query.saved === "choice") return ok((await getTranslations("choice"))("saved"));
  const count = (value: Query[string], max: number) =>
    typeof value === "string" && /^[1-9]\d{0,4}$/.test(value) && Number(value) <= max ? Number(value) : null;
  const added = count(query.added, PEOPLE_MAX);
  const skipped = query.skipped === undefined ? 0 : count(query.skipped, 99_999);
  if (added === null || skipped === null) return null;
  const t = await getTranslations("people");
  return ok(skipped ? `${t("added", { count: added })} ${t("skipped", { count: skipped })}` : t("added", { count: added }));
}
