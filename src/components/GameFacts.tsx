import { getFormatter, getTranslations } from "next-intl/server";
import { inWords, pesos } from "@/i18n/format";

/** When a game's presents are given, its budget if it has one, and when it is deleted. */
export async function GameFacts({ game }: { game: { date: string; deleteOn: string; budgetMin: number | null; budgetMax: number | null } }) {
  const t = await getTranslations("game");
  const format = await getFormatter();
  const { budgetMin: from, budgetMax: to } = game;
  return (
    <div className="facts">
      <p>{t("delivery", { date: inWords(format, game.date) })}</p>
      {from !== null && to !== null ? <p>{t("budgetBoth", { from: pesos(format, from), to: pesos(format, to) })}</p>
        : from !== null ? <p>{t("budgetFrom", { from: pesos(format, from) })}</p>
        : to !== null ? <p>{t("budgetTo", { to: pesos(format, to) })}</p> : null}
      <p className="muted">{t("deletion", { date: inWords(format, game.deleteOn) })}</p>
    </div>
  );
}
