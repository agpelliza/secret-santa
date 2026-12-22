import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { FocusOnScreen } from "@/components/FocusHeading";
import { MessageScreen } from "@/components/MessageScreen";
import { inAppBrowser } from "@/domain/in-app";
import { thisDevice } from "@/server/device";
import { DEAD_LINK, openLink, type OpenedLink } from "@/server/links";
import { currentAccount } from "@/server/session";
import { Confirm } from "./Confirm";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** A person's link. Opening it changes nothing, whoever opens it. */
export default async function LinkPage({ params, searchParams }: Props) {
  const { token } = await params;
  const notYou = "no" in (await searchParams);
  const link = await openLink(token, await thisDevice(), await currentAccount());
  if (!link) redirect(DEAD_LINK);
  if (link.state === "here") redirect(`/play/${link.member_id}`);
  const screen = link.state === "unused" && notYou ? "notYou" : link.state;
  return <><FocusOnScreen screen={screen} /><Screen token={token} link={link} notYou={notYou} /></>;
}

async function Screen({ token, link, notYou }: { token: string; link: Exclude<OpenedLink, { state: "here" }>; notYou: boolean }) {
  const t = await getTranslations("link");
  if (link.state === "elsewhere") return <MessageScreen title={t("usedTitle")} body={t("used", { organizer: link.organizer })} />;
  if (link.state === "organizer") {
    return (
      <MessageScreen title={t("forTitle", { name: link.name })} body={link.used ? t("forUsed", { name: link.name }) : t("for")}>
        <ButtonLink href={`/games/${link.game_id}`}>{t("backToGame")}</ButtonLink>
      </MessageScreen>
    );
  }
  if (notYou) {
    return (
      <MessageScreen title={t("notYouTitle", { name: link.name })} body={t("notYou", { organizer: link.organizer })}>
        <ButtonLink href={`/join/${token}`} variant="ghost">{t("back")}</ButtonLink>
      </MessageScreen>
    );
  }
  const { name, organizer, game } = link;
  return <Confirm token={token} name={name} organizer={organizer} game={game} inApp={inAppBrowser((await headers()).get("user-agent"))} />;
}
