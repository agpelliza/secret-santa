import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { Ways } from "@/components/Ways";
import { PLAYERS_MIN } from "@/domain/names";
import { namesOf } from "../nameOf";
import { DrawForm } from "./DrawForm";
import { LeftOut } from "./LeftOut";
import { openToDraw } from "./openToDraw";

/** "¿Sorteamos?": what the draw does, before doing it. It never says beforehand whether it can be done. */
export default async function DrawPage({ params }: { params: Promise<{ id: string }> }) {
  const { game, players } = await openToDraw(params);
  const t = await getTranslations("draw");
  const waiting = players.filter((person) => person.link && !person.link.used).length;
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: `/games/${game.id}` }} />
      <main>
        <DrawForm game={{ id: game.id, name: game.name }} plays={players.some((person) => person.organizer)}>
          <p>{t("players", { count: players.length })}</p>
          {waiting ? <p className="note">{t("waiting", { count: waiting })}</p> : null}
          <p>{t("secret")}{players.length === PLAYERS_MIN ? ` ${t("three")}` : ""}</p>
          {game.stuck ? (
            <>
              <p className="note">{t("lastTime")}</p>
              {game.named ? <LeftOut left={{ names: namesOf(game, game.leftOut, await getTranslations("game")), named: game.named }} before /> : null}
              <Ways ways={[{ href: `/games/${game.id}/draw/own`, label: t("own") }]} />
            </>
          ) : null}
        </DrawForm>
      </main>
    </div>
  );
}
