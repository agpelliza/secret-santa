import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { findGame } from "@/server/games";
import { requireAccount } from "@/server/session";
import { inWords, pesos } from "@/i18n/format";

const NEEDED = 3;

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const accountId = await requireAccount();
  const game = await findGame(accountId, (await params).id);
  if (!game) notFound();
  const t = await getTranslations("game");
  const format = await getFormatter();
  const { budgetMin: from, budgetMax: to } = game;
  const playing = game.people.filter((person) => person.plays).length;
  return (
    <div className="screen">
      <Header title={game.name} main back={{ label: t("back"), href: "/games" }} />
      <main>
        <div className="facts">
          <p>{t("delivery", { date: inWords(format, game.date) })}</p>
          {from !== null && to !== null ? <p>{t("budgetBoth", { from: pesos(format, from), to: pesos(format, to) })}</p>
            : from !== null ? <p>{t("budgetFrom", { from: pesos(format, from) })}</p>
            : to !== null ? <p>{t("budgetTo", { to: pesos(format, to) })}</p> : null}
        </div>
        <div className="facts">
          <h2 className="big" tabIndex={-1}>{t("playing", { count: playing })}</h2>
          {playing < NEEDED ? <p className="muted">{t("needed", { needed: NEEDED })}</p> : null}
        </div>
        <ul className="people">
          {game.people.map((person) => (
            <li key={person.id}>
              <span className="av" aria-hidden="true">{[...person.name][0]}</span>
              <span className="grow">
                <b>{person.organizer ? t("you", { name: person.name }) : person.name}</b>
                {person.organizer ? <span className="muted">{person.plays ? t("organizesAndPlays") : t("organizesOnly")}</span> : null}
              </span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
