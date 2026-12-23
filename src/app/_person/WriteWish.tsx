import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Header } from "@/components/Header";
import { readProfile } from "@/server/profiles";
import type { AskerAt } from "./asker";
import { WishForm } from "./WishForm";

/** The page where a person adds a wish or, with its id in the address, changes or deletes it. */
export async function WriteWish({ asker, params }: { asker: AskerAt; params?: Promise<{ wish: string }> }) {
  const profile = await readProfile(asker, asker.member);
  if (!profile) redirect(asker.home);
  const id = (await params)?.wish;
  const wish = profile.wishes.find((one) => one.id === id);
  if (id && !wish) redirect(`${asker.home}/profile`);
  const t = await getTranslations("profile");
  return (
    <div className="screen">
      <Header title={wish ? t("changeWish") : t("newWish")} main back={{ label: t("back"), href: `${asker.home}/profile` }} />
      <main>
        {/* A new wish gets its id here, so that sending the form twice adds it once. */}
        <WishForm home={asker.home} id={wish?.id ?? randomUUID()} saved={wish} />
      </main>
    </div>
  );
}
