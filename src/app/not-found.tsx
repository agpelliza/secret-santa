import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/Button";
import { Art } from "@/components/EmptyState";

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <div className="screen">
      <main>
        <span className="brand">{t("app.name")}</span>
        <Art />
        <h1 className="big" tabIndex={-1}>{t("notFound.heading")}</h1>
        <p className="muted">{t("notFound.body")}</p>
        <div className="push" />
        <ButtonLink href="/">{t("notFound.home")}</ButtonLink>
      </main>
    </div>
  );
}
