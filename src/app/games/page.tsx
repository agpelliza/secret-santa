import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { requireAccount } from "@/server/session";

export default async function Games() {
  await requireAccount();
  const t = await getTranslations("games");
  return (
    <div className="screen">
      <Header title={t("title")} main />
      <main />
    </div>
  );
}
