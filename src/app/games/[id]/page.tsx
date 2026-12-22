import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { GameFacts } from "@/components/GameFacts";
import { Header } from "@/components/Header";
import { Ways } from "@/components/Ways";
import { PEOPLE_MAX } from "@/domain/names";
import { linkToken } from "@/server/link-token";
import { People, type Person } from "./People";
import { requireGame } from "./requireGame";

type Query = Record<string, string | string[] | undefined>;
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Query> };

export default async function GamePage({ params, searchParams }: Props) {
  const game = await requireGame(params);
  const t = await getTranslations("game");
  const tWays = await getTranslations();
  const plays = game.people.some((person) => person.organizer && person.plays);
  // The browser needs each unused link before the tap: it may share or copy only right after one.
  const people = game.people.map((person): Person => ({
    ...person,
    link: person.link && { ...person.link, path: person.link.used ? null : `/join/${linkToken(person.link.id)}` },
  }));
  return (
    <div className="screen">
      <Header title={game.name} main back={{ label: t("back"), href: "/games" }} action={{ label: t("edit"), href: `/games/${game.id}/edit` }} />
      <main>
        <People game={{ id: game.id, name: game.name }} people={people} notice={await justDone(await searchParams)}>
          <GameFacts game={game} />
        </People>
        <Ways ways={[
          ...(plays ? [{ href: `/games/${game.id}/profile`, label: tWays("profile.title") }, { href: `/games/${game.id}/choice`, label: tWays("choice.title") }] : []),
          { href: `/games/${game.id}/suggestions`, label: tWays("suggestions.title") },
        ]} />
        <div className="push" />
        <ButtonLink href={`/games/${game.id}/people/new`}>{t("add")}</ButtonLink>
      </main>
    </div>
  );
}

/** What was just done: a saved choice (?saved=choice), or added people and their counts (?added=4&skipped=1). */
async function justDone(query: Query): Promise<string | null> {
  if (query.saved === "choice") return (await getTranslations("choice"))("saved");
  const count = (value: Query[string], max: number) =>
    typeof value === "string" && /^[1-9]\d{0,4}$/.test(value) && Number(value) <= max ? Number(value) : null;
  const added = count(query.added, PEOPLE_MAX);
  const skipped = query.skipped === undefined ? 0 : count(query.skipped, 99_999);
  if (added === null || skipped === null) return null;
  const t = await getTranslations("people");
  return skipped ? `${t("added", { count: added })} ${t("skipped", { count: skipped })}` : t("added", { count: added });
}
