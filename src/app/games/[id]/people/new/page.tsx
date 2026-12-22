import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { findGame } from "@/server/games";
import { requireAccount } from "@/server/session";
import { AddPeople } from "./AddPeople";

export default async function AddPeoplePage({ params }: { params: Promise<{ id: string }> }) {
  const accountId = await requireAccount();
  const game = await findGame(accountId, (await params).id);
  if (!game) notFound();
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
