import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { requireGame } from "../requireGame";
import { DeleteForm } from "./DeleteForm";

/** Asks before deleting a game, and says what goes with it. */
export default async function DeleteGame({ params }: { params: Promise<{ id: string }> }) {
  const game = await requireGame(params);
  const t = await getTranslations("deleteGame");
  const back = `/games/${game.id}/edit`;
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: back }} />
      <main>
        <DeleteForm game={game.id} cancel={back}>
          <p className="big written">{game.name}</p>
          <p>{t("what")}</p>
          {game.drawn ? <p>{t("draw")}</p> : null}
          <p>{t("links")}</p>
          <p><b>{t("final")}</b></p>
        </DeleteForm>
      </main>
    </div>
  );
}
