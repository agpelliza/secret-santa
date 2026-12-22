import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { Header } from "@/components/Header";
import { PEOPLE_MAX } from "@/domain/names";
import { inWords, pesos } from "@/i18n/format";
import { findGame } from "@/server/games";
import { requireAccount } from "@/server/session";
import { People } from "./People";

type Query = Record<string, string | string[] | undefined>;
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Query> };

export default async function GamePage({ params, searchParams }: Props) {
  const accountId = await requireAccount();
  const game = await findGame(accountId, (await params).id);
  if (!game) notFound();
  const t = await getTranslations("game");
  const format = await getFormatter();
  const { budgetMin: from, budgetMax: to } = game;
  return (
    <div className="screen">
      <Header title={game.name} main back={{ label: t("back"), href: "/games" }} action={{ label: t("edit"), href: `/games/${game.id}/edit` }} />
      <main>
        <People game={game.id} people={game.people} notice={await addedNotice(await searchParams)}>
          <div className="facts">
            <p>{t("delivery", { date: inWords(format, game.date) })}</p>
            {from !== null && to !== null ? <p>{t("budgetBoth", { from: pesos(format, from), to: pesos(format, to) })}</p>
              : from !== null ? <p>{t("budgetFrom", { from: pesos(format, from) })}</p>
              : to !== null ? <p>{t("budgetTo", { to: pesos(format, to) })}</p> : null}
          </div>
        </People>
        <div className="push" />
        <ButtonLink href={`/games/${game.id}/people/new`}>{t("add")}</ButtonLink>
      </main>
    </div>
  );
}

/** What adding people just did, from the counts in the address (?added=4&skipped=1). */
async function addedNotice(query: Query): Promise<string | null> {
  const count = (value: Query[string], max: number) =>
    typeof value === "string" && /^[1-9]\d{0,4}$/.test(value) && Number(value) <= max ? Number(value) : null;
  const added = count(query.added, PEOPLE_MAX);
  const skipped = query.skipped === undefined ? 0 : count(query.skipped, 99_999);
  if (added === null || skipped === null) return null;
  const t = await getTranslations("people");
  return skipped ? `${t("added", { count: added })} ${t("skipped", { count: skipped })}` : t("added", { count: added });
}
