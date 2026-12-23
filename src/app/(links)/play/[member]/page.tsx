import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GameFacts } from "@/components/GameFacts";
import { Header } from "@/components/Header";
import { Notice } from "@/components/Notice";
import { PersonName } from "@/components/PersonName";
import { Ways } from "@/components/Ways";
import { Reveal } from "@/app/_person/Reveal";
import { thisDevice } from "@/server/device";
import { DEAD_LINK, participantGame } from "@/server/links";

type Props = { params: Promise<{ member: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** A game as one of its people sees it, on the device that holds their link. */
export default async function PlayPage({ params, searchParams }: Props) {
  const { member } = await params;
  const game = await participantGame(member, await thisDevice());
  if (!game) redirect(DEAD_LINK);
  const t = await getTranslations("play");
  const tGame = await getTranslations("game");
  const tWays = await getTranslations();
  const query = await searchParams;
  const home = `/play/${member}`;
  const organizer = game.people.find((person) => person.organizer)!;
  return (
    <div className="screen">
      <Header title={game.name} main />
      <main>
        {"joined" in query ? <Notice tone="ok">{t("joined")}</Notice> : null}
        {query.saved === "choice" ? <Notice tone="ok">{tWays("choice.saved")}</Notice> : null}
        {"closed" in query && game.drawn ? <Notice tone="stop">{tGame("closed")}</Notice> : null}
        <div className="next">
          <p><b>{game.drawn ? tGame("drawn") : t("waiting")}</b></p>
          {!game.drawn ? <p className="wrap">{t("waitingFor", { organizer: organizer.name })}</p>
            : game.ownList ? <p className="wrap">{t("drawnOwn", { organizer: organizer.name })}</p> : null}
        </div>
        {game.drawn ? <Reveal home={home} seen={game.seen} /> : null}
        <GameFacts game={game} />
        <div>
          <p className="muted">{game.wrote ? t("wrote") : t("write")}</p>
          <Ways ways={[{ href: `${home}/profile`, label: tWays("profile.title") }, ...(game.drawn ? [] : [{ href: `${home}/choice`, label: tWays("choice.title") }])]} />
        </div>
        <h2 className="big">{tGame("playing", { count: game.people.filter((person) => person.plays).length })}</h2>
        <ul className="people">
          {game.people.map((person) => (
            <li key={person.id}>
              <PersonName name={person.id === member ? tGame("you", { name: person.name }) : person.name}
                href={!person.plays ? null : person.id === member ? `${home}/profile` : `${home}/people/${person.id}`}>
                {person.organizer ? person.plays ? t("organizes") : t("organizesOnly") : null}
              </PersonName>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
