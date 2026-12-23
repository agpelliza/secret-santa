import { getFormatter, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { Header } from "@/components/Header";
import { oneYearAfter, todayInBuenosAires } from "@/domain/dates";
import { edit } from "../../actions";
import { GameForm } from "../../GameForm";
import { requireGame } from "../requireGame";

export default async function EditGame({ params }: { params: Promise<{ id: string }> }) {
  const game = await requireGame(params);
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
          typed={{ name: game.name, you: organizer.name, date: game.date, from: amount(game.budgetMin), to: amount(game.budgetMax), keep: String(game.keepMonths), plays: game.drawn ? null : organizer.plays }}
          dates={{ min: game.date < today ? game.date : today, max: oneYearAfter(today) }}
          submit={{ label: t("save"), pending: t("saving") }}
        />
        <div className="away">
          <ButtonLink variant="danger" href={`/games/${game.id}/delete`}>{t("delete")}</ButtonLink>
        </div>
      </main>
    </div>
  );
}
