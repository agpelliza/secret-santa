import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Art } from "./EmptyState";

/** A page that says one thing: the app's name, an illustration, a heading and a line, and what to do next. */
export async function MessageScreen({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  const t = await getTranslations("app");
  return (
    <div className="screen">
      <main>
        <span className="brand">{t("name")}</span>
        <Art small />
        <h1 className="big wrap" tabIndex={-1}>{title}</h1>
        <p className="wrap">{body}</p>
        {children ? <><div className="push" />{children}</> : null}
      </main>
    </div>
  );
}
