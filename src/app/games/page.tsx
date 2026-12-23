import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { Notice } from "@/components/Notice";
import { todayInBuenosAires } from "@/domain/dates";
import { inWords } from "@/i18n/format";
import { listGames } from "@/server/games";
import { accountEmail, requireAccount } from "@/server/session";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** An account's games, and what became of the one it just asked to delete (?deleted, or ?gone if there was none). */
export default async function Games({ searchParams }: Props) {
  const accountId = await requireAccount();
  const [email, games] = await Promise.all([accountEmail(accountId), listGames(accountId, todayInBuenosAires())]);
  const t = await getTranslations("games");
  const format = await getFormatter();
  const query = await searchParams;
  return (
    <div className="screen">
      <Header title={t("title")} main account={{ label: t("account"), href: "/account", initial: email.charAt(0).toUpperCase() }} />
      <main>
        {"deleted" in query ? <Notice tone="ok">{t("deleted")}</Notice> : "gone" in query ? <Notice tone="stop">{t("gone")}</Notice> : null}
        {games.length ? (
          <ul className="games">
            {games.map((game) => (
              <li key={game.id}>
                <Link className="card" href={`/games/${game.id}`}>
                  <b>{game.name}</b>
                  <span className="muted">{t("organizing")}</span>
                  <span className="muted">{t("delivery", { date: inWords(format, game.date) })}</span>
                  <span className="muted">{t("deletion", { date: inWords(format, game.deleteOn) })}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t("empty")}>{t("emptyLede")}</EmptyState>
        )}
        <div className="push" />
        <ButtonLink href="/games/new">{t("create")}</ButtonLink>
      </main>
    </div>
  );
}
