import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { currentAccount } from "@/server/session";

export default async function Games() {
  const accountId = await currentAccount();
  if (!accountId) redirect("/sign-in");
  const t = await getTranslations("games");
  return (
    <div className="screen">
      <Header title={t("title")} main />
      <main />
    </div>
  );
}
