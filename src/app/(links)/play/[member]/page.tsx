import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GameFacts } from "@/components/GameFacts";
import { Header } from "@/components/Header";
import { Notice } from "@/components/Notice";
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
  const organizer = game.people.find((person) => person.organizer)!;
  return (
    <div className="screen">
      <Header title={game.name} main />
      <main>
        {"joined" in (await searchParams) ? <Notice tone="ok">{t("joined")}</Notice> : null}
        <div className="next">
          <p><b>{t("waiting")}</b></p>
          <p className="wrap">{t("waitingFor", { organizer: organizer.name })}</p>
        </div>
        <GameFacts game={game} />
        <h2 className="big">{tGame("playing", { count: game.people.filter((person) => person.plays).length })}</h2>
        <ul className="people">
          {game.people.map((person) => (
            <li key={person.id}>
              <span className="av" aria-hidden="true">{[...person.name][0]}</span>
              <span className="grow">
                <b>{person.id === member ? tGame("you", { name: person.name }) : person.name}</b>
                {person.organizer ? <span className="muted">{person.plays ? t("organizes") : t("organizesOnly")}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
