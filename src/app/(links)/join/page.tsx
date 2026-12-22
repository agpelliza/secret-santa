import { getTranslations } from "next-intl/server";
import { MessageScreen } from "@/components/MessageScreen";

/** The one answer for every link, and every participant's page, that doesn't work on this device. */
export default async function DeadLinkPage() {
  const t = await getTranslations("link");
  return <MessageScreen title={t("deadTitle")} body={t("dead")} />;
}
