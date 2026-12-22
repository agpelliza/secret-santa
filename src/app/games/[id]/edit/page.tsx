import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { oneYearAfter, todayInBuenosAires } from "@/domain/dates";
import { findGame } from "@/server/games";
import { requireAccount } from "@/server/session";
import { edit } from "../../actions";
import { GameForm } from "../../GameForm";

export default async function EditGame({ params }: { params: Promise<{ id: string }> }) {
  const accountId = await requireAccount();
  const game = await findGame(accountId, (await params).id);
  if (!game) notFound();
  const t = await getTranslations("gameForm");
  const format = await getFormatter();
  const amount = (value: number | null) => (value === null ? "" : format.number(value, { useGrouping: "always" }));
  const organizer = game.people.find((person) => person.organizer)!;
  const today = todayInBuenosAires();
  return (
    <div className="screen">
      <Header title={t("editTitle")} main back={{ label: t("back"), href: `/games/${game.id}` }} />
      <main>
        <GameForm
          game={game.id}
          action={edit}
          typed={{ name: game.name, you: organizer.name, date: game.date, from: amount(game.budgetMin), to: amount(game.budgetMax), plays: organizer.plays }}
          dates={{ min: game.date < today ? game.date : today, max: oneYearAfter(today) }}
          submit={{ label: t("save"), pending: t("saving") }}
        />
      </main>
    </div>
  );
}
