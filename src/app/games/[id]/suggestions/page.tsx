import { getTranslations } from "next-intl/server";
import { askerAtGame } from "@/app/_person/asker";
import { Art } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { listSuggestions } from "@/server/exclusions";
import { Suggestions } from "./Suggestions";

/** "A quiénes separar": the pairs the organizer suggests not to draw for each other. */
export default async function SuggestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { game, account } = await askerAtGame(params);
  const t = await getTranslations("suggestions");
  const tGame = await getTranslations("game");
  const players = game.people.filter((person) => person.plays).map(({ id, name, organizer }) => ({ id, name: organizer ? tGame("you", { name }) : name }));
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: `/games/${game.id}` }} />
      <main>
        {players.length < 2 ? <div className="empty"><Art small /><p>{t("tooFew")}</p></div>
          : <Suggestions game={game.id} players={players} suggestions={await listSuggestions(account, game.id)} />}
      </main>
    </div>
  );
}
