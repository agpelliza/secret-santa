import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { oneYearAfter, todayInBuenosAires } from "@/domain/dates";
import { KEEP_USUAL } from "@/domain/game-form";
import { requireAccount } from "@/server/session";
import { create } from "../actions";
import { GameForm } from "../GameForm";

export default async function NewGame() {
  await requireAccount();
  const t = await getTranslations("gameForm");
  const today = todayInBuenosAires();
  return (
    <div className="screen">
      <Header title={t("newTitle")} main back={{ label: t("back"), href: "/games" }} />
      <main>
        <GameForm
          action={create}
          typed={{ name: "", you: "", date: "", from: "", to: "", keep: String(KEEP_USUAL), plays: true }}
          dates={{ min: today, max: oneYearAfter(today) }}
          submit={{ label: t("create"), pending: t("creating") }}
        />
      </main>
    </div>
  );
}
