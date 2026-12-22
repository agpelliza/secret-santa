import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { todayInBuenosAires } from "@/domain/dates";
import { inWords } from "@/i18n/format";
import { listGames } from "@/server/games";
import { accountEmail, requireAccount } from "@/server/session";

export default async function Games() {
  const accountId = await requireAccount();
  const [email, games] = await Promise.all([accountEmail(accountId), listGames(accountId, todayInBuenosAires())]);
  const t = await getTranslations("games");
  const format = await getFormatter();
  return (
    <div className="screen">
      <Header title={t("title")} main account={{ label: t("account"), href: "/account", initial: email.charAt(0).toUpperCase() }} />
      <main>
        {games.length ? (
          <ul className="games">
            {games.map((game) => (
              <li key={game.id}>
                <Link className="card" href={`/games/${game.id}`}>
                  <b>{game.name}</b>
                  <span className="muted">{t("organizing")}</span>
                  <span className="muted">{t("delivery", { date: inWords(format, game.date) })}</span>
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
