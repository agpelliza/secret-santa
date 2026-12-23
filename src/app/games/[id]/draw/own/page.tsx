import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { Header } from "@/components/Header";
import { listOf } from "@/domain/names";
import { listSuggestions } from "@/server/exclusions";
import { nameOf } from "../../nameOf";
import { openToDraw } from "../openToDraw";
import { OwnListForm } from "./OwnListForm";

/** "Sortear con tu lista": only the pairs in "A quiénes separar" count. It opens once an ordinary draw couldn't be made. */
export default async function DrawOwnPage({ params }: { params: Promise<{ id: string }> }) {
  const { game, account } = await openToDraw(params);
  if (!game.stuck) redirect(`/games/${game.id}/draw`);
  const t = await getTranslations("draw");
  const tGame = await getTranslations("game");
  const tSuggestions = await getTranslations("suggestions");
  const pairs = await listSuggestions(account, game.id);
  const names = new Map(game.people.map((person) => [person.id, nameOf(person, tGame)]));
  return (
    <div className="screen">
      <Header title={t("ownTitle")} main back={{ label: t("back"), href: `/games/${game.id}/draw` }} />
      <main>
        <OwnListForm game={game.id}>
          <p>{t("ownHelp")}</p>
          <p className="muted">{t("ownFirst")}</p>
          <h2 className="big">{tSuggestions("title")}</h2>
          {pairs.length ? (
            <ul className="pairs">
              {pairs.map(({ id: pair, one, other }) => (
                <li key={pair}><span>{listOf([one, other].flatMap((id) => names.get(id) ?? []))}</span></li>
              ))}
            </ul>
          ) : <p>{t("ownEmpty")}</p>}
          <ButtonLink variant="ghost" href={`/games/${game.id}/suggestions?from=draw`}>{t("ownChange")}</ButtonLink>
          <p className="note">{t("ownTold")}</p>
        </OwnListForm>
      </main>
    </div>
  );
}
