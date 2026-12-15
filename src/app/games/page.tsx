import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { db } from "@/server/db";
import { requireAccount } from "@/server/session";

export default async function Games() {
  const accountId = await requireAccount();
  const [row] = await db()`select app.account_email(${accountId}::uuid) as email`;
  const email = (row?.email as string | undefined) ?? "";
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
