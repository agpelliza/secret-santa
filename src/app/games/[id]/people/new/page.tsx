import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { requireGame } from "../../requireGame";
import { AddPeople } from "./AddPeople";

export default async function AddPeoplePage({ params }: { params: Promise<{ id: string }> }) {
  const game = await requireGame(params);
  if (game.drawn) redirect(`/games/${game.id}?closed`);
  const t = await getTranslations("people");
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: `/games/${game.id}` }} />
      <main>
        <AddPeople game={game.id} taken={game.people.map((person) => person.name)} />
      </main>
    </div>
  );
}
