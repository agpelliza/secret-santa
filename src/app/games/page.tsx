import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { accountEmail, requireAccount } from "@/server/session";

export default async function Games() {
  const accountId = await requireAccount();
  const email = await accountEmail(accountId);
  const t = await getTranslations("games");
  return (
    <div className="screen">
      <Header title={t("title")} main account={{ label: t("account"), href: "/account", initial: email.charAt(0).toUpperCase() }} />
      <main>
        <EmptyState title={t("empty")}>{t("emptyLede")}</EmptyState>
      </main>
    </div>
  );
}
