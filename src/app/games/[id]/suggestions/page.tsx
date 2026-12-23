import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { askerAtGame } from "@/app/_person/asker";
import { Header } from "@/components/Header";
import { listSuggestions } from "@/server/exclusions";
import { nameOf } from "../nameOf";
import { Suggestions } from "./Suggestions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** "A quiénes separar": the pairs the organizer suggests not to draw for each other. ?from=draw: opened to draw with only this list. */
export default async function SuggestionsPage({ params, searchParams }: Props) {
  const { game, account } = await askerAtGame(params);
  if (game.drawn) redirect(`/games/${game.id}?closed`);
  const toDraw = (await searchParams).from === "draw";
  const t = await getTranslations("suggestions");
  const tGame = await getTranslations("game");
  const players = game.people.filter((person) => person.plays).map((person) => ({ id: person.id, name: nameOf(person, tGame) }));
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: `/games/${game.id}${toDraw ? "/draw/own" : ""}` }} />
      <main>
        <Suggestions game={game.id} help={toDraw ? t("helpDraw") : t("help")} players={players} suggestions={await listSuggestions(account, game.id)} />
      </main>
    </div>
  );
}
