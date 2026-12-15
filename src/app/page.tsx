import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { Art } from "@/components/EmptyState";

// Static: a signed-in device is sent to My games by the proxy, before this renders.
export default async function Home() {
  const t = await getTranslations();
  return (
    <div className="screen">
      <main>
        <h1 className="brand">{t("app.name")}</h1>
        <Art />
        <p className="huge">{t("home.tagline")}</p>
        <p className="muted">{t("home.lede")}</p>
        <div className="push" />
        <ButtonLink href="/sign-in">{t("home.signIn")}</ButtonLink>
        <p className="muted center">{t("home.noPasswords")}</p>
      </main>
    </div>
  );
}
