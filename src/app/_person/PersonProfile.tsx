import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Art } from "@/components/EmptyState";
import { Header } from "@/components/Header";
import { readProfile } from "@/server/profiles";
import type { AskerAt } from "./asker";
import { Wishes, Written } from "./Written";

/** What someone else in the game wrote. If they left or don't play, the list opens instead. */
export async function PersonProfile({ asker, params }: { asker: AskerAt; params: Promise<{ person: string }> }) {
  const profile = await readProfile(asker, (await params).person);
  if (!profile) redirect(asker.home);
  const t = await getTranslations("profile");
  const { name, about, wishes } = profile;
  return (
    <div className="screen">
      <Header title={name} main back={{ label: t("back"), href: asker.home }} />
      <main>
        {about ? <Written text={about} /> : null}
        {wishes.length ? <><h2 className="big">{t("wishes")}</h2><Wishes wishes={wishes} /></> : null}
        {!about && !wishes.length ? <div className="empty"><Art small /><p className="wrap">{t("nothing", { name })}</p></div> : null}
      </main>
    </div>
  );
}
