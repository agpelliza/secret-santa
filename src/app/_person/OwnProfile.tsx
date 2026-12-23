import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { Header } from "@/components/Header";
import { Notice } from "@/components/Notice";
import { WISHES_MAX } from "@/domain/profile";
import { readProfile } from "@/server/profiles";
import type { AskerAt } from "./asker";
import { Wishes, Written } from "./Written";

/** What each word in the address says was just saved. */
const savedKey = { about: "savedAbout", wish: "savedWish", deleted: "deletedWish" } as const;
const isSaved = (word: unknown): word is keyof typeof savedKey => typeof word === "string" && Object.hasOwn(savedKey, word);

export type Query = Promise<Record<string, string | string[] | undefined>>;

/** "Tu perfil": what a person wrote, with the ways to change it. */
export async function OwnProfile({ asker, query }: { asker: AskerAt; query: Query }) {
  const profile = await readProfile(asker, asker.member);
  if (!profile) redirect(asker.home);
  const { saved } = await query;
  const t = await getTranslations("profile");
  const { about, wishes } = profile;
  const here = `${asker.home}/profile`;
  return (
    <div className="screen">
      <Header title={t("title")} main back={{ label: t("back"), href: asker.home }} />
      <main>
        {isSaved(saved) ? <Notice tone="ok">{t(savedKey[saved])}</Notice> : null}
        <p className="muted">{t("optional")}</p>
        <h2 className="big">{t("about")}</h2>
        {about ? <Written text={about} /> : <p className="muted">{t("aboutHelp")}</p>}
        <ButtonLink variant="ghost" href={`${here}/about`}>{about ? t("changeAbout") : t("writeAbout")}</ButtonLink>
        <h2 className="big">{t("wishes")}</h2>
        {wishes.length ? <Wishes wishes={wishes} edit={here} /> : <p className="muted">{t("wishesHelp")}</p>}
        {wishes.length < WISHES_MAX ? <ButtonLink variant="ghost" href={`${here}/wishes/new`}>{t("addWish")}</ButtonLink>
          : <p className="muted">{t("enoughWishes", { max: WISHES_MAX })}</p>}
      </main>
    </div>
  );
}
