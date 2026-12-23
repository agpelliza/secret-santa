import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { readProfile } from "@/server/profiles";
import { AboutForm } from "./AboutForm";
import type { AskerAt } from "./asker";

/** The page where a person writes about themselves. */
export async function WriteAbout({ asker }: { asker: AskerAt }) {
  const profile = await readProfile(asker, asker.member);
  if (!profile) redirect(asker.home);
  const t = await getTranslations("profile");
  return (
    <div className="screen">
      <Header title={t("about")} main back={{ label: t("back"), href: `${asker.home}/profile` }} />
      <main>
        <AboutForm home={asker.home} about={profile.about ?? ""} />
      </main>
    </div>
  );
}
