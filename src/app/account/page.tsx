import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { accountEmail, requireAccount } from "@/server/session";
import { SignOut } from "./SignOut";

export default async function Account() {
  const accountId = await requireAccount();
  const email = await accountEmail(accountId);
  const t = await getTranslations("account");
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: "/games" }} />
      <main>
        <div className="li">
          <span>{t("email")}</span>
          <span className="muted">{email}</span>
        </div>
        <p className="muted">{t("unused")}</p>
        <SignOut />
      </main>
    </div>
  );
}
