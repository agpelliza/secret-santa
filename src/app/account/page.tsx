import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { db } from "@/server/db";
import { requireAccount } from "@/server/session";
import { SignOut } from "./SignOut";

export default async function Account() {
  const accountId = await requireAccount();
  const [row] = await db()`select app.account_email(${accountId}::uuid) as email`;
  const t = await getTranslations("account");
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: "/games" }} />
      <main>
        <div className="li">
          <span>{t("email")}</span>
          <span className="muted">{row?.email as string}</span>
        </div>
        <SignOut />
      </main>
    </div>
  );
}
