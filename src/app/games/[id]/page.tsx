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
  const tProfile = await getTranslations("profile");
  // The browser needs each unused link before the tap: it may share or copy only right after one.
  const people = game.people.map((person): Person => ({
    ...person,
    link: person.link && { ...person.link, path: person.link.used ? null : `/join/${linkToken(person.link.id)}` },
  }));
  return (
    <div className="screen">
      <Header title={game.name} main back={{ label: t("back"), href: "/games" }} action={{ label: t("edit"), href: `/games/${game.id}/edit` }} />
      <main>
        <People game={{ id: game.id, name: game.name }} people={people} notice={await addedNotice(await searchParams)}>
          <GameFacts game={game} />
        </People>
        {game.people.some((person) => person.organizer && person.plays) ? <Ways ways={[{ href: `/games/${game.id}/profile`, label: tProfile("title") }]} /> : null}
        <div className="push" />
        <ButtonLink href={`/games/${game.id}/people/new`}>{t("add")}</ButtonLink>
      </main>
    </div>
  );
}

/** What adding people just did, from the counts in the address (?added=4&skipped=1). */
async function addedNotice(query: Query): Promise<string | null> {
  const count = (value: Query[string], max: number) =>
    typeof value === "string" && /^[1-9]\d{0,4}$/.test(value) && Number(value) <= max ? Number(value) : null;
  const added = count(query.added, PEOPLE_MAX);
  const skipped = query.skipped === undefined ? 0 : count(query.skipped, 99_999);
  if (added === null || skipped === null) return null;
  const t = await getTranslations("people");
  return skipped ? `${t("added", { count: added })} ${t("skipped", { count: skipped })}` : t("added", { count: added });
}
