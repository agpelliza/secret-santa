import { useTranslations } from "next-intl";
import { Reveal } from "@/app/_person/Reveal";
import { HandOver } from "@/components/HandOver";

/** What the organizer sees first once the game is drawn. plays: whether they play, and so give to someone. */
export function AfterDraw({ game, plays }: { game: { id: string; name: string; ownList: boolean }; plays: boolean }) {
  const t = useTranslations("game");
  return (
    <>
      <div className="next">
        <p><b>{t("drawn")}</b></p>
        <p>{game.ownList ? t("drawnOwn") : t("drawnHelp")}</p>
      </div>
      {plays ? <Reveal home={`/games/${game.id}`} /> : null}
      <HandOver label={t("tell")} message={t(game.ownList ? "newsOwn" : "news", { game: game.name })} />
    </>
  );
}
