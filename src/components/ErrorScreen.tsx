"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "./EmptyState";
import { Header } from "./Header";

type Text = { heading: string; body: string; retry: string };
type Props = {
  /** The header's title: the page that failed to open. */
  title: string;
  error: unknown;
  retry: () => void;
  text: Text;
};

/** A route's error boundary: the page's title from the messages, and the error text. */
export function RouteError({ titleKey, error, retry }: { titleKey: "app.name" | "games.title" | "account.title"; error: unknown; retry: () => void }) {
  const t = useTranslations();
  return <ErrorScreen title={t(titleKey)} error={error} retry={retry} text={{ heading: t("error.heading"), body: t("error.body"), retry: t("error.retry") }} />;
}

/** A page that failed to open: "Algo salió mal", and a button that tries it again. */
export function ErrorScreen({ title, error, retry, text }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="screen">
      <Header title={title} />
      <main>
        <EmptyState title={text.heading} heading>{text.body}</EmptyState>
        <div className="push" />
        <button type="button" className="btn" onClick={() => retry()}>{text.retry}</button>
      </main>
    </div>
  );
}
